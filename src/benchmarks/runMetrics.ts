import { join } from "node:path";

import { runMetricsExperiments } from "./metricsExperiment";
import { exportMetricsResults } from "./metricsBenchmarkExporter";

console.log("Starting metrics benchmarks...\n");

const results = runMetricsExperiments();

const outputDirectory = join(process.cwd(), "results", "metrics");

exportMetricsResults(results, outputDirectory);

console.log(`\nResults exported to: ${outputDirectory}`);
console.log(`Benchmark configurations: ${results.length}`);
console.log("\nMetrics benchmarks completed.");
