import { join } from "node:path";

import { runMemoryBenchmarks } from "./memoryBenchmark";
import { exportMemoryBenchmarkResults } from "./memoryBenchmarkExporter";

console.log("Starting memory benchmarks...\n");

const results = runMemoryBenchmarks();

const outputDirectory = join(process.cwd(), "results", "memory");

exportMemoryBenchmarkResults(results, outputDirectory);

console.log(`\nResults exported to: ${outputDirectory}`);
console.log(`Benchmark configurations: ${results.length}`);
console.log("\nMemory benchmarks completed.");
