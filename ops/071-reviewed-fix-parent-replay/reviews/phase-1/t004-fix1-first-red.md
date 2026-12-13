# T004 exact stock setup overwrite red

Stock `red.sh 1 fix-1` on tests-only commit `f8e9f7c64a76577640ffdb0a7ba6f1b79571e761`, tree `b2150e892e1fbe0c18202a3d5c48bc1bf61ff291`, reached one structured assertion failure in the dedicated integration fixture. It was occurrence 1 of `expect({ report, fixLog }).toMatchObject({` on line 354. The wrapper exited zero, with test exit 1 and no resume. The earlier marker assertion passed and the fixture parsed the fix-plane log. That marker attests to the setup replacement of the reviewed bytes. The compact assertion result records a mismatch in the report and fix log comparison.

Independent review matched the exact test-only diff, official diagnostic, original phase ledger and red log preservation, appended fix ledger, live main and owner refs, process drainage, private checkout removal, and empty stderr. Raw stock JSON SHA-256 is `b38f46d6d9e79cd755977d91536078cdeba1b4668a8e8de087da9be48391735e`; the [fix red log](red-fix-1.log) SHA-256 is `10b766be0d404e3a3e40d6ece26929199707fb579f0a14a9405b2d236004ec2f`.

The fix red requires a correction that preserves reviewed projected files through setup and worker execution. This reached failure supplies the test-first record. Fresh canonical, broader controls and required hosted gates remain pending.
