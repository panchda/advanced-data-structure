import { join } from "node:path";

import { runSearchScenarioBenchmarks } from "./searchScenarioBenchmark";
import { exportBenchmarkResults } from "./benchmarkExporter";

console.log("Starting search scenario benchmarks...\n");

const results = runSearchScenarioBenchmarks();

const outputDirectory = join(process.cwd(), "results", "search-scenarios");

exportBenchmarkResults(results, outputDirectory);

console.log(`\nResults exported to: ${outputDirectory}`);
console.log(`Benchmark configurations: ${results.length}`);
console.log("\nSearch scenario benchmarks completed.");
