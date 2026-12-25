import { join } from "node:path";

import { runLocalityExperiments } from "./localityExperiment";
import { exportLocalityResults } from "./localityBenchmarkExporter";

console.log("Starting locality benchmarks...\n");

const results = runLocalityExperiments();

const outputDirectory = join(process.cwd(), "results", "locality");

exportLocalityResults(results, outputDirectory);

console.log(`\nResults exported to: ${outputDirectory}`);
console.log(`Benchmark configurations: ${results.length}`);
console.log("\nLocality benchmarks completed.");
