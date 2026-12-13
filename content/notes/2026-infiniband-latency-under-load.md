This explainer draws on the December 2026 [InfiniBand course project](/projects/infiniband-isolation/), which compares LCI over verbs with MPICH over UCX on two QDR InfiniBand nodes.

## One link, two jobs

A background worker is trying to deliver as much payload as possible. A 64-byte probe is trying to get a quick reply. When the jobs compete for the same communication resources, a small probe can spend much more time waiting than traveling. Dedicating communication resources gives the probe its own path through the software stack while both streams still use the same physical link.

## Read latency alongside throughput

With eight workers sending 1 MiB messages, LCI’s mean per-launch p99 round-trip time fell from 2,129.28 to 22.21 microseconds in the dedicated layout. With MPICH it went from 6,907.40 to 19.81 microseconds. Bulk payload rates stayed between 31.532 and 31.711 Gb/s. Each p99 is computed within a launch, then averaged across six launches per configuration.

The shared LCI measurements often fell in bands separated by about a bulk transfer’s estimated serialization interval. That pattern suggests interference on the shared path. The experiment leaves the shares attributable to locks, progress, and NIC queues unresolved.

## What a training step sees

In a synthetic two-stage pipeline, resource dedication helped LCI most in the larger message cases with little compute between sends. In the 16 KiB CPU training example, changing from serial scheduling to one-forward-one-backward did more for step rate than dedication. An application only benefits from shorter communication waits when those waits change the time spent on its critical path.

[Read the mixed-message results](https://github.com/Jdsb06/nhpc-project/blob/main/docs/results-summary.md) and the [pipeline controls](https://github.com/Jdsb06/nhpc-project/blob/main/docs/pipeline-results.md).
