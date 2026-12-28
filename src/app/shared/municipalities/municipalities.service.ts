import { Injectable } from '@angular/core';

export interface Municipality {
  readonly name: string;
  /** Two letters, e.g. BA. */
  readonly province: string;
  /** One, or one per area in the big cities; none for a few new municipalities. */
  readonly postcodes: readonly string[];
  /** The name in the second official language, e.g. Bozen. */
  readonly otherName?: string;
}

/** Lower case, no accents, words separated by one space: "Forlì" = "forli", "L'Aquila" = "l aquila". */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
}

const compact = (normalized: string) => normalized.replaceAll(' ', '');

class Entry {
  private readonly names: readonly string[];

  constructor(readonly municipality: Municipality) {
    this.names = [municipality.name, municipality.otherName ?? ''].filter(Boolean).map(normalize);
  }

  is(query: string): boolean {
    return this.names.some((name) => compact(name) === compact(query));
  }

  /** 0 the whole name, 1 its beginning, 2 the beginning of its words ("reggio emilia"), null no match. */
  rank(query: string): number | null {
    if (this.is(query)) return 0;
    if (this.names.some((name) => compact(name).startsWith(compact(query)))) return 1;
    const parts = query.split(' ');
    const matches = this.names.some((name) => {
      const words = name.split(' ');
      return parts.every((part) => words.some((word) => word.startsWith(part)));
    });
    return matches ? 2 : null;
  }
}

/** Search on the loaded list, which is sorted by population: equal ranks keep that order. */
export class MunicipalityIndex {
  private readonly entries: readonly Entry[];

  /** @param lines `name|province|postcodes|other name`, see maintenance/municipalities. */
  constructor(lines: readonly string[]) {
    this.entries = lines.map((line) => {
      const [name, province, postcodes, otherName] = line.split('|');
      return new Entry({ name, province, postcodes: postcodes ? postcodes.split(' ') : [], otherName });
    });
  }

  search(text: string, limit = 8): Municipality[] {
    const query = normalize(text);
    if (query.length < 2) return [];
    const byRank: Municipality[][] = [[], [], []];
    for (const entry of this.entries) {
      const rank = entry.rank(query);
      if (rank !== null) byRank[rank].push(entry.municipality);
    }
    return byRank.flat().slice(0, limit);
  }

  /** The only municipality with this name; null when none or several have it (Samone, Livo, Castro…). */
  find(text: string): Municipality | null {
    const query = normalize(text);
    const found = query ? this.entries.filter((entry) => entry.is(query)) : [];
    return found.length === 1 ? found[0].municipality : null;
  }
}

/** The Italian municipalities: a chunk of its own, loaded once and only by who needs it. */
@Injectable({ providedIn: 'root' })
export class MunicipalitiesService {
  private index?: Promise<MunicipalityIndex>;

  load(): Promise<MunicipalityIndex> {
    this.index ??= import('./municipalities.json').then(
      (file) => new MunicipalityIndex(file.default.municipalities),
      (error: unknown) => {
        this.index = undefined; // the next focus tries again
        throw error;
      },
    );
    return this.index;
  }
}
