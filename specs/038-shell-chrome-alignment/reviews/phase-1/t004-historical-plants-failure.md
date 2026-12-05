# Historical T004 Plants failure

The official decoded log for historical run 46092973214 Plants planning job 140817887034 shows that `gate:plants -- --affected "$PHASE_BASE" --list` exited 2 because `1451b45ba68a5780693d69935e8a87f9c7419fc6` did not resolve. The exact commit is an ancestor of the pinned checkout `be87fedd`. This job used the default shallow checkout, while other lanes explicitly fetched full history. The shell stopped before the list comparison or `--plan` call. The shard job was skipped, and the aggregate reported missing results. [Plan log](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46092973214/job/140817887034) · [Aggregate log](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46092973214/job/140817992707)

The current ordinary hosted workflow uses `--plan` without a historical base argument. The local exact candidate produced 77 shard IDs. The historical failure and the current local plan provide no hosted shard execution or verdict.
