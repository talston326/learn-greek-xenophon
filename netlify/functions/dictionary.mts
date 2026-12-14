import type { Config } from "@netlify/functions";
import { createDatabaseClient, getConnectionString, jsonResponse } from "./_shared/course-auth.mts";
import { consolidateRows, normalizeGreek } from "./_shared/dictionary-core.mjs";

type DatabaseClient = ReturnType<typeof createDatabaseClient>;

async function getVocabularyRows(client: DatabaseClient) {
  const result = await client.query(`
    SELECT vi.id, to_jsonb(vi) AS item,
      COALESCE(jsonb_agg(DISTINCT jsonb_build_object(
        'slug', l.slug, 'numberLabel', l.number_label, 'title', l.title,
        'moduleSortOrder', m.sort_order, 'lessonSortOrder', l.sort_order
      )) FILTER (WHERE l.id IS NOT NULL), '[]'::jsonb) AS lesson_refs
    FROM public.vocabulary_items vi
    JOIN public.lesson_vocabulary lv ON lv.vocabulary_item_id = vi.id
    JOIN public.lessons l ON l.id = lv.lesson_id
    JOIN public.modules m ON m.id = l.module_id
    GROUP BY vi.id ORDER BY vi.lemma, vi.display_form
  `);
  return result.rows.map(row => ({id: row.id, source: "vocabulary", item: row.item, lessonRefs: row.lesson_refs}));
}

export default async (request: Request) => {
  if (request.method !== "GET") return jsonResponse({error: "Method not allowed"}, 405);
  const url = new URL(request.url);
  const detailRequest = url.searchParams.has("entry");
  const key = normalizeGreek(url.searchParams.get("entry") || "").toLocaleLowerCase("el-GR");
  if (detailRequest && (!key || key.length > 250)) return jsonResponse({error: "Invalid dictionary entry"}, 400);
  const connectionString = getConnectionString();
  if (!connectionString) return jsonResponse({error: "Database is not configured"}, 500);
  const client = createDatabaseClient(connectionString);
  try {
    await client.connect();
    if (detailRequest) {
      // Exact NFC keys preserve distinctions such as τις/τίς and iota subscripts.
      const result = await client.query("SELECT content, lesson_slugs, revision FROM public.dictionary_entries WHERE entry_key = $1", [key]);
      const record = result.rows[0];
      if (!record) return jsonResponse({error: "Dictionary entry not found"}, 404);
      const lessons = await client.query(`SELECT l.slug, l.number_label AS "numberLabel", l.title,
        m.sort_order AS "moduleSortOrder", l.sort_order AS "lessonSortOrder"
        FROM public.lessons l JOIN public.modules m ON m.id = l.module_id
        WHERE l.slug = ANY($1::text[]) ORDER BY m.sort_order, l.sort_order`, [record.lesson_slugs]);
      return jsonResponse({ok: true, entry: {...record.content, lessons: lessons.rows}, revision: record.revision});
    }
    const vocabularyRows = await getVocabularyRows(client);
    const summaries = await client.query("SELECT entry_key, part_of_speech, search_forms, search_meanings, revision FROM public.dictionary_entries");
    const expanded = new Map(summaries.rows.map(row => [row.entry_key, row]));
    const entries = consolidateRows(vocabularyRows).map(entry => {
      const detail = expanded.get(entry.key);
      return {...entry, partOfSpeech: detail?.part_of_speech || entry.partOfSpeech,
        forms: Array.from(new Set([...entry.forms, ...(detail?.search_forms || [])])),
        searchMeanings: detail?.search_meanings || [],
        hasFullEntry: Boolean(detail)};
    });
    return jsonResponse({ok: true, generatedAt: new Date().toISOString(),
      source: {vocabularyRows: vocabularyRows.length, glossRows: 0, fullEntries: expanded.size}, entries});
  } catch (error) {
    console.error("Failed to load dictionary", error);
    return jsonResponse({error: "Failed to load dictionary"}, 500);
  } finally { await client.end(); }
};

export const config: Config = {path: "/api/dictionary", method: ["GET"]};
