/**
 * Manual pipeline runner — for testing locally
 * Usage: npm run pipeline:run
 */
import { runDailyPipeline } from '../src/lib/scheduler/daily-pipeline';

console.log('Starting manual pipeline run...\n');

runDailyPipeline()
  .then((result) => {
    console.log('\n=== Pipeline Result ===');
    console.log(`Discovered: ${result.discovered}`);
    console.log(`Enriched:   ${result.enriched}`);
    console.log(`Scored:     ${result.scored}`);
    console.log(`Contacted:  ${result.contacted}`);
    console.log(`Duration:   ${Math.round(result.duration / 1000)}s`);
    if (result.errors.length) {
      console.log(`Errors (${result.errors.length}):`);
      result.errors.forEach((e) => console.log(' -', e));
    }
    process.exit(0);
  })
  .catch((err) => {
    console.error('Pipeline failed:', err);
    process.exit(1);
  });
