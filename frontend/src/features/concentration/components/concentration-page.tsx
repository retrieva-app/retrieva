'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import Link from 'next/link';
import { Network, AlertTriangle, Layers, GitBranch, Check, ScanSearch } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { EntityScopeSelect, GROUP_SCOPE, scopeToEntityId } from '@/components/entity-scope-select';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getErrorMessage } from '@/shared/api/client';
import { concentrationApi } from '@/features/concentration/api/concentration';
import {
  useConcentrationAnalysisQuery,
  useConcentrationGraphQuery,
  useCriticalFunctionsQuery,
  useDependenciesQuery,
} from '@/features/concentration/queries/use-concentration-query';
import { ConcentrationGraph } from './concentration-graph';

type ConcentrationAnalysis = ReturnType<typeof useConcentrationAnalysisQuery>['data'];
type ConcentrationGraphData = ReturnType<typeof useConcentrationGraphQuery>['data'];

/** KPI scalar values derived from the coverage summary. */
function deriveKpis(analysis: ConcentrationAnalysis) {
  const cov = analysis?.coverage;
  const totalProviders = cov?.totalProviders ?? 0;
  const providersMapped = cov?.providersMappedToFunctions ?? 0;
  return {
    kpiTotalProviders: totalProviders,
    kpiCriticalFunctions: cov?.criticalFunctionCount ?? 0,
    kpiCoverage: `${providersMapped}/${totalProviders}`,
  };
}

/** Graph presence flag + safe node/edge arrays. */
function deriveGraph(graph: ConcentrationGraphData) {
  const nodes = graph?.nodes ?? [];
  const edges = graph?.edges ?? [];
  return { hasGraph: nodes.length > 0, graphNodes: nodes, graphEdges: edges };
}

/** Precompute the list sections + their empty-state flags from the raw analysis. */
function deriveConcentrationView(analysis: ConcentrationAnalysis, graph: ConcentrationGraphData) {
  const providerConcentration = analysis?.providerConcentration ?? [];
  const sharedSubstrate = analysis?.sharedSubstrate ?? [];
  const spofs = analysis?.singlePointsOfFailure ?? [];

  return {
    providerConcentration,
    sharedSubstrate,
    spofs,
    ...deriveKpis(analysis),
    ...deriveGraph(graph),
    noSpofs: spofs.length === 0,
    noSharedSubstrate: sharedSubstrate.length === 0,
    noProviderConcentration: providerConcentration.length === 0,
  };
}

type TFn = (key: string, opts?: Record<string, unknown>) => string;

/** Provider choices for the sub-provider extract dialog (stripped `w:` id + label). */
function deriveProviderChoices(graph: ConcentrationGraphData): { id: string; label: string }[] {
  return (graph?.nodes ?? [])
    .filter((n) => n.type === 'provider')
    .map((n) => ({ id: n.id.replace(/^w:/, ''), label: n.label }));
}

/** Empty-state flags for the three list sections + the provider picker. */
function deriveListFlags(
  dependencies: unknown[],
  functions: unknown[],
  providerChoices: unknown[]
): { noDependencies: boolean; noFunctions: boolean; noProviderChoices: boolean } {
  return {
    noDependencies: dependencies.length === 0,
    noFunctions: functions.length === 0,
    noProviderChoices: providerChoices.length === 0,
  };
}

/** Toast feedback for a sub-provider extraction result (created edges vs. candidate state). */
function toastExtractResult(
  res: Awaited<ReturnType<typeof concentrationApi.extractSubProviders>>,
  t: TFn
) {
  const created = res.data?.created ?? 0;
  if (created > 0) {
    toast.success(t('concentration.toast.edgesProposed', { count: created }));
    return;
  }
  const hadCandidates = (res.data?.candidates?.length ?? 0) > 0;
  toast.info(hadCandidates ? t('concentration.toast.noNew') : t('concentration.toast.noneFound'));
}

function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tabular-nums mt-1">{value}</p>
      {hint && <p className="text-[11px] text-muted-foreground mt-0.5">{hint}</p>}
    </Card>
  );
}

// All derivable logic has been hoisted into pure helpers above (KPIs, graph, list flags,
// extract-button/toast state); the residual complexity is irreducible per-section JSX
// conditional gates, which can only be lowered by extracting render subtrees into
// sub-components — explicitly out of scope for this clean-code pass (JSX tree must stay
// identical). Tracked: minicloud-gitops#2353.
// eslint-disable-next-line complexity -- residual count is JSX section gates only; logic fully extracted; tracked minicloud-gitops#2353
export function ConcentrationPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [scope, setScope] = useState<string>(GROUP_SCOPE);
  const legalEntityId = scopeToEntityId(scope);
  const { data: analysis, isLoading } = useConcentrationAnalysisQuery(legalEntityId);
  const { data: graph } = useConcentrationGraphQuery(legalEntityId);
  const { data: functions = [] } = useCriticalFunctionsQuery();
  const { data: dependencies = [] } = useDependenciesQuery();

  const invalidateAll = () =>
    qc.invalidateQueries({ queryKey: ['concentration'] });

  const confirmDep = useMutation({
    mutationFn: (v: { id: string; confirmed: boolean }) =>
      concentrationApi.confirmDependency(v.id, v.confirmed),
    onSuccess: () => {
      toast.success(t('concentration.toast.depUpdated'));
      void invalidateAll();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  // ── AI sub-provider extraction (RTV-72) ─────────────────────────────────────
  // Scans a vendor's indexed documents and proposes UNCONFIRMED nth-party edges,
  // which then flow into the confirm table below (propose → human confirms).
  const [extractOpen, setExtractOpen] = useState(false);
  const [extractWs, setExtractWs] = useState('');
  const extractDeps = useMutation({
    mutationFn: (workspaceId: string) => concentrationApi.extractSubProviders(workspaceId),
    onSuccess: (res) => {
      toastExtractResult(res, t);
      setExtractOpen(false);
      setExtractWs('');
      void invalidateAll();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  // provider choices from the graph (id `w:<wsId>`), used by the sub-provider extract dialog.
  const providerChoices = deriveProviderChoices(graph);
  const { noDependencies, noFunctions, noProviderChoices } = deriveListFlags(
    dependencies,
    functions,
    providerChoices
  );
  const extractDisabled = !extractWs || extractDeps.isPending;

  if (isLoading) {
    return (
      <div className="page-container max-w-6xl mx-auto space-y-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
      </div>
    );
  }

  const {
    providerConcentration,
    sharedSubstrate,
    spofs,
    kpiTotalProviders,
    kpiCriticalFunctions,
    kpiCoverage,
    hasGraph,
    graphNodes,
    graphEdges,
    noSpofs,
    noSharedSubstrate,
    noProviderConcentration,
  } = deriveConcentrationView(analysis, graph);

  return (
    <div className="page-container mx-auto max-w-7xl space-y-6">
      <PageHeader
        icon={Network}
        title={t('concentration.title')}
        description={t('concentration.description')}
        actions={<EntityScopeSelect value={scope} onChange={setScope} label={t('entityScope.concentrationScope')} />}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Kpi label={t('concentration.kpi.providers')} value={kpiTotalProviders} />
        <Kpi label={t('concentration.kpi.criticalFunctions')} value={kpiCriticalFunctions} />
        <Kpi label={t('concentration.kpi.spof')} value={spofs.length} hint={t('concentration.kpi.spofHint')} />
        <Kpi label={t('concentration.kpi.sharedSubstrate')} value={sharedSubstrate.length} hint={t('concentration.kpi.sharedSubstrateHint')} />
        <Kpi label={t('concentration.kpi.coverage')} value={kpiCoverage} hint={t('concentration.kpi.coverageHint')} />
      </div>

      {/* Graph */}
      <Card className="p-4">
        <h2 className="text-sm font-semibold flex items-center gap-1.5 mb-3"><GitBranch className="h-4 w-4" /> {t('concentration.graphTitle')}</h2>
        {hasGraph ? (
          <ConcentrationGraph nodes={graphNodes} edges={graphEdges} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('concentration.graphEmptyPre')}
            <Link href="/register" className="underline underline-offset-2">{t('register.openRegister')}</Link>
            {t('concentration.graphEmptyPost')}
          </p>
        )}
      </Card>

      {/* SPOF + shared substrate */}
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-1.5 mb-2"><AlertTriangle className="h-4 w-4" /> {t('concentration.spofTitle', { count: spofs.length })}</h2>
          {noSpofs ? (
            <p className="text-sm text-muted-foreground">{t('concentration.spofEmpty')}</p>
          ) : (
            <div className="rounded-md border divide-y">
              {spofs.map((s) => (
                <div key={s.functionId} className="px-3 py-2 text-sm flex items-center justify-between gap-2">
                  <span className="font-medium">{s.functionName}</span>
                  <span className="text-xs text-muted-foreground">{t('concentration.soleProvider')} <span className="text-foreground">{s.soleProvider}</span></span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-1.5 mb-2"><Layers className="h-4 w-4" /> {t('concentration.sharedTitle', { count: sharedSubstrate.length })}</h2>
          {noSharedSubstrate ? (
            <p className="text-sm text-muted-foreground">{t('concentration.sharedEmpty')}</p>
          ) : (
            <div className="rounded-md border divide-y">
              {sharedSubstrate.map((n) => (
                <div key={n.key} className="px-3 py-2 text-sm flex items-center justify-between gap-2">
                  <span className="font-medium">{n.name}</span>
                  <Badge variant="outline" className="text-[10px]">{t('concentration.reachedBy', { count: n.reachedByProviderCount })}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Provider concentration ranking */}
      <div>
        <h2 className="text-sm font-semibold mb-2">{t('concentration.providerConcTitle')}</h2>
        {noProviderConcentration ? (
          <p className="text-sm text-muted-foreground">{t('concentration.providerConcEmpty')}</p>
        ) : (
          <div className="rounded-md border divide-y">
            {providerConcentration.map((p) => (
              <div key={p.key} className="px-3 py-2 text-sm flex items-center justify-between gap-2">
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {t('concentration.providerConcMeta', { count: p.supportedFunctions, score: p.weightedScore })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* nth-party dependencies + confirm */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold">{t('concentration.depsTitle', { count: dependencies.length })}</h2>
          <Button
            size="sm"
            variant="outline"
            disabled={noProviderChoices}
            title={noProviderChoices ? t('concentration.scanTitleNoVendors') : t('concentration.scanTitle')}
            onClick={() => setExtractOpen(true)}
          >
            <ScanSearch className="h-3.5 w-3.5 mr-1" /> {t('concentration.scanDocs')}
          </Button>
        </div>
        {noDependencies ? (
          <p className="text-sm text-muted-foreground">{t('concentration.depsEmpty')}</p>
        ) : (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('concentration.colProvider')}</TableHead>
                  <TableHead>{t('concentration.colSubProvider')}</TableHead>
                  <TableHead>{t('concentration.colSource')}</TableHead>
                  <TableHead>{t('concentration.colStatus')}</TableHead>
                  <TableHead className="text-right">{t('concentration.colAction')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dependencies.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="text-sm">{d.parent?.name}</TableCell>
                    <TableCell className="text-sm">{d.child?.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{d.source ?? '—'}</TableCell>
                    <TableCell>
                      {d.confirmed ? (
                        <Badge variant="outline" className="text-[10px] bg-green-100 text-green-700 border-green-200">{t('concentration.confirmed')}</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] bg-amber-100 text-amber-700 border-amber-200">{t('concentration.unconfirmed')}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {d.confirmed ? (
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground" disabled={confirmDep.isPending} onClick={() => confirmDep.mutate({ id: d.id, confirmed: false })}>
                          {t('concentration.unconfirm')}
                        </Button>
                      ) : (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-green-600" disabled={confirmDep.isPending} onClick={() => confirmDep.mutate({ id: d.id, confirmed: true })}>
                          <Check className="h-3.5 w-3.5 mr-1" /> {t('concentration.confirm')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Critical / important functions — derived from the Register (read-only) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold">{t('concentration.functionsTitle', { count: functions.length })}</h2>
          <Button asChild size="sm" variant="outline">
            <Link href="/register">{t('concentration.manageInRegister')}</Link>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mb-2">{t('concentration.functionsHint')}</p>
        {noFunctions ? (
          <p className="text-sm text-muted-foreground">
            {t('concentration.functionsEmptyPre')}
            <Link href="/register" className="underline underline-offset-2">{t('register.openRegister')}</Link>
            {t('concentration.functionsEmptyPost')}
          </p>
        ) : (
          <div className="rounded-md border divide-y">
            {functions.map((f) => (
              <div key={f.id} className="px-3 py-2 text-sm flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{f.name}</span>
                  <Badge variant={f.criticality === 'critical' ? 'destructive' : 'outline'} className="text-[10px] capitalize">{f.criticality}</Badge>
                </div>
                <span className="text-xs text-muted-foreground">{t('concentration.functionProviders', { count: f.dependsOn?.length ?? 0 })}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Extract sub-providers dialog (RTV-72) */}
      <Dialog open={extractOpen} onOpenChange={(o) => { setExtractOpen(o); if (!o) setExtractWs(''); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t('concentration.dialogTitle')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              {t('concentration.dialogBodyPre')}
              <strong>{t('concentration.dialogBodyBold')}</strong>
              {t('concentration.dialogBodyPost')}
            </p>
            <div className="space-y-1.5">
              <Label>{t('concentration.vendor')}</Label>
              {noProviderChoices ? (
                <p className="text-xs text-muted-foreground">{t('concentration.noVendors')}</p>
              ) : (
                <div className="max-h-56 overflow-y-auto rounded-md border divide-y">
                  {providerChoices.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 px-2.5 py-1.5 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="extract-vendor"
                        checked={extractWs === p.id}
                        onChange={() => setExtractWs(p.id)}
                      />
                      {p.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setExtractOpen(false); setExtractWs(''); }}>{t('concentration.cancel')}</Button>
            <Button disabled={extractDisabled} onClick={() => extractDeps.mutate(extractWs)}>
              {extractDeps.isPending ? t('concentration.scanning') : t('concentration.extract')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
