'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookText, FileDown, AlertTriangle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EntityScopeSelect, GROUP_SCOPE, scopeToEntityId } from '@/components/entity-scope-select';
import { registerApi, type RegisterRow } from '@/features/register/api/register';
import { useRegisterQuery } from '@/features/register/queries/use-register-query';

// Template keys we surface as tabs (RT.02.01); labels are resolved via i18n register.templates.<key>.
const TEMPLATE_KEYS = ['B_01', 'B_02', 'B_03', 'B_05', 'subcontracting', 'links', 'entities_making_use'];

const humanize = (k: string) =>
  k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const columnsOf = (rows: RegisterRow[]): string[] =>
  rows.length === 0 ? [] : Object.keys(rows[0]).filter((k) => !k.startsWith('_'));

function cell(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (Array.isArray(v)) return v.join(', ');
  return String(v);
}

function TemplateTable({ rows }: { rows: RegisterRow[] }) {
  const { t } = useTranslation();
  const cols = useMemo(() => columnsOf(rows), [rows]);
  if (rows.length === 0)
    return <p className="text-sm text-muted-foreground py-8 text-center">{t('register.noRows')}</p>;
  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>{cols.map((c) => <TableHead key={c} className="whitespace-nowrap">{humanize(c)}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i}>
              {cols.map((c) => <TableCell key={c} className="text-sm whitespace-nowrap">{cell(r[c])}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function RegisterPage() {
  const { t } = useTranslation();
  const [scope, setScope] = useState<string>(GROUP_SCOPE);
  const legalEntityId = scopeToEntityId(scope);
  const { data: register, isLoading } = useRegisterQuery(legalEntityId);

  const templateKeys = register ? Object.keys(register.templates).filter((k) => TEMPLATE_KEYS.includes(k)) : [];

  return (
    <div className="page-container mx-auto max-w-7xl">
      <PageHeader
        icon={BookText}
        title={t('register.title')}
        description={<>{t('register.description')}{register ? ` · ${register.version}` : ''}.</>}
        actions={
          <div className="flex items-center gap-2">
            <EntityScopeSelect value={scope} onChange={setScope} label={t('entityScope.registerScope')} />
            <Button size="sm" variant="outline" onClick={() => registerApi.export('xlsx', undefined, legalEntityId)}>
              <FileDown className="h-4 w-4 mr-2" /> {t('register.exportXlsx')}
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : !register ? (
        <p className="text-sm text-muted-foreground">{t('register.loadError')}</p>
      ) : (
        <Tabs defaultValue={templateKeys[0] ?? 'gaps'}>
          <TabsList className="flex-wrap h-auto">
            {templateKeys.map((k) => (
              <TabsTrigger key={k} value={k}>
                {t(`register.templates.${k}`)}
                <Badge variant="secondary" className="ml-1.5 text-[10px]">{register.templates[k].length}</Badge>
              </TabsTrigger>
            ))}
            <TabsTrigger value="gaps">
              {t('register.gaps')}
              {register.gaps.length > 0 && <Badge variant="destructive" className="ml-1.5 text-[10px]">{register.gaps.length}</Badge>}
            </TabsTrigger>
          </TabsList>

          {templateKeys.map((k) => (
            <TabsContent key={k} value={k} className="space-y-2">
              <div className="flex justify-end">
                <Button size="sm" variant="ghost" onClick={() => registerApi.export('csv', k, legalEntityId)}>
                  <FileDown className="h-3.5 w-3.5 mr-1.5" /> {t('register.csv')}
                </Button>
              </div>
              <TemplateTable rows={register.templates[k]} />
            </TabsContent>
          ))}

          <TabsContent value="gaps">
            {register.gaps.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">{t('register.noGaps')}</p>
            ) : (
              <div className="rounded-md border divide-y">
                {register.gaps.map((g, i) => (
                  <div key={i} className="px-3 py-2 text-sm flex items-center gap-3">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                    <Badge variant="outline" className="text-[10px]">{g.template}</Badge>
                    <span className="font-medium">{g.label}</span>
                    <span className="text-muted-foreground text-xs">{g.ref ?? ''}</span>
                    <span className="text-muted-foreground text-xs ml-auto">{g.reason}</span>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
