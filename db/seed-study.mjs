import { access, readFile } from 'node:fs/promises';
import pg from 'pg';
import { studyChapterByEvent } from '../public/catalog-events.js';
import { studyBank } from '../dist/study-bank.js';
import { cycleTwoBank } from '../dist/study-bank-cycle-two.js';
import { cycleThreeBank } from '../dist/study-bank-cycle-three.js';
import { cycleFourBank } from '../dist/study-bank-cycle-four.js';

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString || new URL(connectionString).hostname.includes('-pooler')) {
  throw new Error('DATABASE_URL_UNPOOLED must contain the direct database connection.');
}

const args = process.argv.slice(2);
const includeCycleFour = args.includes('--include-cycle-four');
const includeCycleThree = includeCycleFour || args.includes('--include-cycle-three');
const includeCycleTwo = includeCycleThree || args.includes('--include-cycle-two');
const selectedBank = {
  ...studyBank,
  ...(includeCycleTwo && cycleTwoBank),
  ...(includeCycleThree && cycleThreeBank),
  ...(includeCycleFour && cycleFourBank),
};
const catalog = JSON.parse(await readFile(new URL('../public/events.json', import.meta.url), 'utf8'));
const chapters = catalog.filter(entry => entry.level === 1 && /^\d+\./.test(entry.title));
const chapterByEvent = studyChapterByEvent(catalog, []);
const readableIds = new Set(catalog.filter(entry => entry.lines.some(line => line.trim())).map(entry => entry.id));
const migrations = ['./003_study.sql', './008_study_recall_prediction.sql'];
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 10_000 });
try {
  await client.connect();
  for (const migration of migrations) {
    await client.query(await readFile(new URL(migration, import.meta.url), 'utf8'));
  }
  await client.query('BEGIN');
  await client.query("SELECT pg_advisory_xact_lock(hashtext('history-timeline.study.seed'))");
  let objectiveCount = 0;
  let questionCount = 0;
  for (const [position, chapter] of chapters.entries()) {
    const writtenChapter = await client.query(`
      INSERT INTO study.chapter (id, position) VALUES ($1, $2)
      ON CONFLICT (id) DO UPDATE SET position = EXCLUDED.position
      WHERE chapter.position = EXCLUDED.position
      RETURNING id
    `, [chapter.id, position]);
    if (writtenChapter.rowCount !== 1) throw new Error('Study chapter changed position: ' + chapter.id);

    for (const objective of selectedBank[chapter.id] ?? []) {
      if (!objective.eventIds.every(id => readableIds.has(id) && chapterByEvent.get(id) === chapter.id)) {
        throw new Error('Study objective points outside its chapter: ' + objective.id);
      }
      const writtenObjective = await client.query(`
        INSERT INTO study.objective (id, chapter_id, event_ids, difficulty) VALUES ($1, $2, $3, $4)
        ON CONFLICT (id) DO UPDATE SET event_ids = EXCLUDED.event_ids, difficulty = EXCLUDED.difficulty
        WHERE objective.chapter_id = EXCLUDED.chapter_id
        RETURNING id
      `, [objective.id, chapter.id, objective.eventIds, objective.difficulty]);
      if (writtenObjective.rowCount !== 1) throw new Error('Study objective changed chapter: ' + objective.id);
      objectiveCount++;

      for (const question of objective.questions) {
        if (question.excerpt) {
          const { paragraphs, attribution, sourceUrl } = question.excerpt;
          if (!Array.isArray(paragraphs) || !paragraphs.length || paragraphs.length > 6 ||
              !paragraphs.every(value => typeof value === 'string' && value.trim() && value.length <= 2000) ||
              typeof attribution !== 'string' || !attribution.trim() ||
              (sourceUrl !== undefined && (!URL.canParse(sourceUrl) || new URL(sourceUrl).protocol !== 'https:'))) {
            throw new Error('Invalid study excerpt metadata: ' + question.id);
          }
        }
        if (question.image) {
          const { path, alt, width, height, caption, credit, license, licenseUrl, sourceUrl } = question.image;
          if (!/^\/media\/[a-f0-9]{64}\.(avif|webp|png|jpe?g)$/.test(path) ||
              ![alt, caption, credit, license].every(value => typeof value === 'string' && value.trim()) ||
              ![width, height].every(value => Number.isInteger(value) && value > 0) ||
              ![licenseUrl, sourceUrl].every(value => URL.canParse(value) && new URL(value).protocol === 'https:')) {
            throw new Error('Invalid study image metadata: ' + question.id);
          }
          await access(new URL('../public' + path, import.meta.url));
        }
        const writtenQuestion = await client.query(`
          INSERT INTO study.question (id, version, objective_id, definition) VALUES ($1, $2, $3, $4)
          ON CONFLICT (id, version) DO UPDATE SET definition = EXCLUDED.definition
          WHERE question.objective_id = EXCLUDED.objective_id AND question.definition = EXCLUDED.definition
          RETURNING id
        `, [question.id, question.version, objective.id, question]);
        if (writtenQuestion.rowCount !== 1) throw new Error('Bump the version of changed question: ' + question.id);
        questionCount++;
      }
    }
  }
  await client.query('COMMIT');
  console.log(`Study catalog: ${chapters.length} chapters, ${objectiveCount} objectives, ${questionCount} question versions`);
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('Study migration failed:', error.code ?? error.name, error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
