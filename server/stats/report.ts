import { POST_PAGE_PREFIX, STATS_RANGES, type StatsCount, type StatsReport } from '../../shared/stats.js';
import { apiError, json, methodNotAllowed } from '../http.js';
import { type DayCounters, readDays, readStatsConfig } from './store.js';

type Tally = Map<string, number>;

function add(tally: Tally, id: string, count: number): void {
  tally.set(id, (tally.get(id) ?? 0) + count);
}

function sorted(tally: Tally): StatsCount[] {
  return [...tally].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}

/** `ad:değer` biçimini ilk iki noktadan böler; değer iki nokta içerebilir (`post:<slug>`). */
function split(field: string): [string, string] {
  const at = field.indexOf(':');
  return at === -1 ? [field, ''] : [field.slice(0, at), field.slice(at + 1)];
}

export function buildReport(days: DayCounters[]): StatsReport {
  const tallies = {
    pages: new Map<string, number>(),
    posts: new Map<string, number>(),
    locales: new Map<string, number>(),
    contacts: new Map<string, number>(),
    catalogs: new Map<string, number>(),
    downloads: new Map<string, number>(),
    levels: new Map<string, number>(),
    provinces: new Map<string, number>(),
    buildings: new Map<string, number>(),
  };
  const riskGroups: Record<string, Tally> = {
    level: tallies.levels,
    province: tallies.provinces,
    building: tallies.buildings,
  };

  const totals = days.map(({ date, counters }) => {
    const day = { date, views: 0, contacts: 0, downloads: 0, requests: 0 };
    for (const [field, count] of counters) {
      const [kind, rest] = split(field);
      if (kind === 'view') {
        const [locale, page] = split(rest);
        day.views += count;
        add(tallies.locales, locale, count);
        if (page.startsWith(POST_PAGE_PREFIX)) add(tallies.posts, page.slice(POST_PAGE_PREFIX.length), count);
        else add(tallies.pages, page, count);
      } else if (kind === 'contact') {
        day.contacts += count;
        add(tallies.contacts, rest, count);
      } else if (kind === 'download') {
        day.downloads += count;
        add(tallies.downloads, rest, count);
      } else if (kind === 'catalog') {
        add(tallies.catalogs, rest, count);
      } else if (kind === 'risk') {
        if (rest === 'total') day.requests += count;
        else {
          const [group, value] = split(rest);
          const tally = riskGroups[group];
          if (tally) add(tally, value, count);
        }
      }
    }
    return day;
  });

  return {
    days: totals,
    pages: sorted(tallies.pages),
    posts: sorted(tallies.posts),
    locales: sorted(tallies.locales),
    contacts: sorted(tallies.contacts),
    catalogs: sorted(tallies.catalogs),
    downloads: sorted(tallies.downloads),
    risk: {
      levels: sorted(tallies.levels),
      provinces: sorted(tallies.provinces),
      buildings: sorted(tallies.buildings),
    },
  };
}

/** `GET /api/admin/stats?days=7|30|90` (oturum `handler.ts` içinde doğrulanır). */
export async function handleAdminStats(request: Request, method: string): Promise<Response> {
  if (method !== 'GET') return methodNotAllowed(['GET']);

  const requested = Number(new URL(request.url).searchParams.get('days'));
  const range = STATS_RANGES.find((value) => value === requested);
  if (!range) return apiError('invalid_request', 400);

  const config = readStatsConfig();
  if (!config) return apiError('stats_not_configured', 503);

  return json(buildReport(await readDays(config, range)));
}
