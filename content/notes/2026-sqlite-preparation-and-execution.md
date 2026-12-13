This explainer draws on the November 2026 course report for [Inside SQLite’s query planner](/projects/sqlite-query-optimization/). The bench results below were recorded in that project.

## Two clocks

SQLite does planning work when it prepares a statement. Executing the resulting plan is a separate cost. On TPC-H SF1 query 8, connected-prefix pruning sent 244 candidate extensions to the cost evaluation step, down from 823. Median preparation fell from 31.463 to 22.430 microseconds. Median execution was nearly unchanged at 152.695 and 152.834 milliseconds. Both builds chose the same plan and returned the same rows.

## A prefix can carry an index opportunity

An equality graph can reveal which tables share a join predicate. Requiring a growing prefix to stay connected makes the candidate search smaller. But an intermediate prefix can also make values available together. In the project’s selective-dimensions counterexample, removing that prefix cost SQLite a lookup that used both columns of a composite index. Median execution went from 3.987 to 40.259 microseconds.

That difference is why the report tracks preparation and execution separately. A planner change that pays for itself on one workload can spend the savings many times over on another.

## What the timings cover

The course report compares matched builds on one Linux i3-1315U machine with warm caches. Trace builds counted candidate extensions. Separate timing builds disabled tracing, with 28 measurements per workload, build, and phase. Each preparation sample averaged 300 individually timed calls.

[Read the final course report](https://github.com/Jdsb06/adbms-project/blob/main/output/report/final-project-report.pdf).
