import { join } from "node:path";

import { runExtendedBenchmarks } from "./extendedBenchmark";
import { exportBenchmarkResults } from "./benchmarkExporter";

console.log("Starting extended benchmarks...\n");

const results = runExtendedBenchmarks();

const outputDirectory = join(process.cwd(), "results", "extended");

exportBenchmarkResults(results, outputDirectory);

console.log(`\nResults exported to: ${outputDirectory}`);
console.log(`Benchmark configurations: ${results.length}`);
console.log("\nExtended benchmarks completed.");
