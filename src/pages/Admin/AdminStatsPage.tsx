import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LEVELS, optionsOf } from '../../../shared/risk';
import { isContactChannel, STATS_RANGES, type StatsCount, type StatsRange, type StatsReport } from '../../../shared/stats';
import { Button } from '../../components/ui/Button';
import { BRAND_NAMES } from '../../content/catalog';
import { CITEL_SHELF } from '../../content/citel';
import { isProductKey, isServiceId, ROUTE_KEYS } from '../../content/navigation';
import adminStyles from './Admin.module.css';
import { errorCode, fetchAdminPosts, fetchStats } from './adminApi';
import { useAdminContext } from './adminContext';
import { DailyChart } from './DailyChart';
import { errorKey } from './errorKey';
import styles from './Stats.module.css';
import { StatsList } from './StatsList';

const TOTALS = ['views', 'requests', 'contacts', 'downloads'] as const;
const DEFAULT_RANGE: StatsRange = 30;

type State =
  | { status: 'loading' }
  | { status: 'error'; key: ReturnType<typeof errorKey> }
  | { status: 'ready'; report: StatsReport };

/** Site istatistikleri (`/admin-panel/statistics`): ziyaret, iletişim, katalog ve risk talebi sayıları. */
export function AdminStatsPage() {
  const { t, i18n } = useTranslation(['admin', 'common', 'risk']);
  const { expireSession } = useAdminContext();
  const [range, setRange] = useState<StatsRange>(DEFAULT_RANGE);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [postTitles, setPostTitles] = useState<ReadonlyMap<string, string>>(new Map());
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isActive = true;
    fetchStats(range)
      .then((report) => isActive && setState({ status: 'ready', report }))
      .catch((error: unknown) => {
        if (!isActive) return;
        if (errorCode(error) === 'unauthorized') expireSession();
        else setState({ status: 'error', key: errorKey(error) });
      });
    return () => {
      isActive = false;
    };
  }, [range, reloadCount, expireSession]);

  // Yazı başlıkları alınamazsa listede yazının adresi görünür.
  useEffect(() => {
    let isActive = true;
    fetchAdminPosts()
      .then((posts) => isActive && setPostTitles(new Map(posts.map((post) => [post.slug, post.title.tr]))))
      .catch(() => undefined);
    return () => {
      isActive = false;
    };
  }, []);

  const reload = (nextRange: StatsRange) => {
    setState({ status: 'loading' });
    setRange(nextRange);
    setReloadCount((count) => count + 1);
  };

  const pageLabel = (id: string) => {
    const key = ROUTE_KEYS.find((candidate) => candidate === id);
    if (!key) return id;
    if (isServiceId(key)) return t(`common:services.${key}.title`);
    if (!isProductKey(key)) return t(`common:nav.items.${key}`);
    const products = t('common:nav.items.products');
    return key === 'products' ? products : `${products}: ${BRAND_NAMES[key]}`;
  };

  const catalogLabel = (slug: string) => {
    const item = CITEL_SHELF.find((candidate) => candidate.slug === slug);
    return item ? t(`common:catalog.citel.${item.slug}`) : slug;
  };

  const downloadLabel = (id: string) => {
    const [folder, file] = id.split('/');
    return folder === 'citel' ? `CITEL: ${catalogLabel(file)}` : `${folder.toUpperCase()}: ${file}`;
  };

  const rows = (counts: StatsCount[], label: (id: string) => string) =>
    counts.map(({ id, count }) => ({ id, count, label: label(id) }));

  const lists = (report: StatsReport) => [
    {
      group: 'traffic' as const,
      items: [
        { id: 'pages' as const, rows: rows(report.pages, pageLabel) },
        { id: 'posts' as const, rows: rows(report.posts, (slug) => postTitles.get(slug) ?? slug) },
        {
          id: 'locales' as const,
          rows: rows(report.locales, (id) => (id === 'en' ? t('common:language.en') : t('common:language.tr'))),
        },
      ],
    },
    {
      group: 'interest' as const,
      items: [
        {
          id: 'contacts' as const,
          rows: rows(report.contacts, (id) => (isContactChannel(id) ? t(`stats.channels.${id}`) : id)),
        },
        { id: 'catalogs' as const, rows: rows(report.catalogs, catalogLabel) },
        { id: 'downloads' as const, rows: rows(report.downloads, downloadLabel) },
      ],
    },
    {
      group: 'risk' as const,
      items: [
        {
          id: 'levels' as const,
          rows: rows(report.risk.levels, (id) => {
            const level = LEVELS.find((candidate) => candidate === id);
            return level ? t(`risk:levels.${level}`) : id;
          }),
        },
        {
          id: 'buildings' as const,
          rows: rows(report.risk.buildings, (id) =>
            optionsOf('buildingType').includes(id)
              ? t(`risk:questions.buildingType.options.${id as 'industrial'}.label`)
              : id,
          ),
        },
        { id: 'provinces' as const, rows: rows(report.risk.provinces, (id) => id) },
      ],
    },
  ];

  return (
    <>
      <div className={adminStyles.titleRow}>
        <h1 className={adminStyles.heading}>{t('stats.title')}</h1>
        <div className={styles.ranges} role="group" aria-label={t('stats.rangeLabel')}>
          {STATS_RANGES.map((value) => (
            <Button
              key={value}
              variant={value === range ? 'primary' : 'ghost'}
              size="sm"
              aria-pressed={value === range}
              onClick={() => value !== range && reload(value)}
            >
              {t('stats.range', { days: value })}
            </Button>
          ))}
        </div>
      </div>

      {state.status === 'loading' && (
        <p className={adminStyles.muted} role="status">
          {t('loading')}
        </p>
      )}

      {state.status === 'error' && (
        <div className={adminStyles.errorBox} role="alert">
          <p>{t(state.key)}</p>
          <Button variant="ghost" size="sm" onClick={() => reload(range)}>
            {t('posts.retry')}
          </Button>
        </div>
      )}

      {state.status === 'ready' && (
        <div className={styles.page}>
          <dl className={styles.totals}>
            {TOTALS.map((total) => (
              <div key={total} className={styles.card}>
                <dt className={styles.muted}>{t(`stats.totals.${total}`)}</dt>
                <dd className={styles.total}>
                  {state.report.days.reduce((sum, day) => sum + day[total], 0).toLocaleString(i18n.language)}
                </dd>
              </div>
            ))}
          </dl>
          <DailyChart key={range} days={state.report.days} />
          {lists(state.report).map(({ group, items }) => (
            <div key={group} className={styles.group}>
              <h2 className={styles.groupTitle}>{t(`stats.groups.${group}`)}</h2>
              <div className={styles.grid}>
                {items.map((item) => (
                  <StatsList key={item.id} title={t(`stats.sections.${item.id}`)} rows={item.rows} />
                ))}
              </div>
            </div>
          ))}
          <p className={styles.muted}>{t('stats.note')}</p>
        </div>
      )}
    </>
  );
}
