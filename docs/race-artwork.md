# Race artwork

The public player, Creator Studio and the offline comparison renderer use the same 720 × 1280 coordinates. Local artwork loads before playback or encoding. When replacing assets, run `node --experimental-strip-types --test scripts/race-artwork.test.mjs scripts/race-identity.test.mjs` and review both a passing frame and the final frame.

## Portraits and shirts

The five portrait crops are from the supplied reference `Jx4SGrClhfxK5xWk.mp4` at 11.43 seconds (86 × 94, x=140, y=258/377/495/614/732), plus the second Diomande crop at 35.20 seconds (x=140, y=377). The renderer masks the original backgrounds at draw time. They are identity artwork, not a historical kit record. Do not use a portrait after a club change without matching artwork. For other players, draw club-inspired shirts with monograms. No clip audio or original graphics are used in the export beyond these portraits.

The four supplied squad photos are stored unchanged at `public/race/yamal-{2023,2024,2025,2026}.png`, keyed by Barça season start. For the two white-background shots the canvas uses an outline; the others have built-in transparency. The season, not rank, chooses the photo. In career comparisons the checkpoint's calendar date selects the club season. International-only rows never use these photos. The earlier debut season uses a shirt illustration. The [club's number history](https://www.fcbarcelona.com/en/news/4314453/lamine-yamal-is-the-fc-barcelona-no-10) informs the fallback shirts.

## Crests

Prefer the existing site crest catalogue. The remainder are local copies of club assets from the league feed, plus [Sporting CP via UEFA](https://www.uefa.com/uefachampionsleague/history/clubs/50149/). In career mode the Ronaldo badge switches to Manchester United at his [first appearance](https://www.manutd.com/en/mutv/videos/detail/man-utd-4-bolton-wanderers-0-extended-highlights-premier-league-2003-04). National-team-only comparisons use federation marks. Review rights before distributing third-party artwork commercially.

- [Sporting CP](https://img.uefa.com/imgml/TP/teams/logos/100x100/50149.png)
- [Hoffenheim](https://cdn.pitchapi.dev/images/teams/b5ac3a3e493c752b9eb37367f9d58d704dbccf83b0b325090c5b89c327f212fd.webp)
- [Brentford](https://cdn.pitchapi.dev/images/teams/b914ebfd30484229c1ef50cb5af2d029a2d17cab7a76b3761c02125657b2a40a.webp)
- [Mainz 05](https://cdn.pitchapi.dev/images/teams/78d5a44b02c256582756d96a8783071ad2369b050e514c17359836acca508669.webp)
- [Parma](https://cdn.pitchapi.dev/images/teams/2bc9e6c9d46925f545749ecd287f49bb9ab6671e48084d1ad6093334b4df069d.webp)
- [1. FC Köln](https://cdn.pitchapi.dev/images/teams/b586b79d51436583827db4053e71f243046c61dd2523b5a50d7cc05a921900ec.webp)
- [Cagliari](https://cdn.pitchapi.dev/images/teams/fc041ee03885d9b8da088ad78d69f3a6b3c58cbad38c8aa8725af7edfb75fa62.webp)
- [Juventus](https://cdn.pitchapi.dev/images/teams/7eaf5f4fe543152082fc53d035dc7f0663b4a090cab3ab701fc5f4df3a711784.webp)
- [RB Leipzig](https://cdn.pitchapi.dev/images/teams/d0ea8dba830e1ec387985c6fa33f8f4c101f61c955c46054bb406a32e57b4e6d.webp)
- [Manchester United](https://cdn.pitchapi.dev/images/teams/d64e82187ecc985ae095feba4db1dd6607f7009424f39a745102713bb0e1e6bb.webp)
- [VfB Stuttgart](https://cdn.pitchapi.dev/images/teams/3e4064e2cf85702db11b273fb3d69d3bad241733eba932255961f48a2a08b452.webp)
- [Como](https://cdn.pitchapi.dev/images/teams/35f069058222c070820cbf97102be4379a619b2c9892b41f0ee6c4d1920bdec9.webp)
- [Lens](https://cdn.pitchapi.dev/images/teams/d7424c5e0e5cb6adc67ed5a1119d16f497a63f31ca406127d9563afc29e59d11.webp)
- [Roma](https://cdn.pitchapi.dev/images/teams/ad80e0ea1049979b20dd51e024dc82d40e9b665e8081ab02534310f38427b4ef.webp)
- [Nottingham Forest](https://cdn.pitchapi.dev/images/teams/9a75c18cb269334abe4d7ac16a6f454eb48cf25bb2c0ec2679fdd0dd33070d0d.webp)
- [Rennes](https://cdn.pitchapi.dev/images/teams/87e4093af8a42182c2394abd11392cfe7a9b5988266f8161a20e126a66a8238b.webp)
- [Manchester City](https://cdn.pitchapi.dev/images/teams/a9cf2c0ab02055725d2a2a279706c44e1d375a2d3ec3cd0f67625ba883f0257d.webp)
- [Bayer Leverkusen](https://cdn.pitchapi.dev/images/teams/2e47f0a718e58090d287870e5eef626c90b236d75fff1e901cd6b35235adb0c7.webp)
- [Brighton & Hove Albion](https://cdn.pitchapi.dev/images/teams/edc80a6849f7358a9c1656ab7a28be3d2ed9c1acfba36b4efca7dfea00bfb769.webp)
- [Le Mans](https://cdn.pitchapi.dev/images/teams/1cb6a08139354588a88094bbdfa0f38eb68cbb145b19af79fe548402d4534de4.webp)
- [Angers](https://cdn.pitchapi.dev/images/teams/97e37649cadc979d8f16bc30ef4064d4144b44dad5392d4eb8585ff6947d367a.webp)
- [Frosinone](https://cdn.pitchapi.dev/images/teams/097fc95a83112a7fa163b200006b2fdffd2823180101ff48cf116ec881a3d0f0.webp)
- [Málaga](https://cdn.pitchapi.dev/images/teams/3da2b557c37768939a618508757dbf4923370ed95b9b79a02645e0396dae068b.webp)
- [Strasbourg](https://cdn.pitchapi.dev/images/teams/e49b6b67d4f44ab2182c8f2384be346d13f717d85c447736c43e52ae587de406.webp)
- [Monza](https://cdn.pitchapi.dev/images/teams/a5a467d0b57c46c33fa2b4b156dcadebe20de96e848a4a09fad642ad6d6bb7de.webp)
- [Liverpool](https://cdn.pitchapi.dev/images/teams/5538ce3ddde32fc5d72918ee128c4b04a49443a3586aec8e7e99d911d3d36c99.webp)
- [Toulouse](https://cdn.pitchapi.dev/images/teams/1f5139af48bf869cbecf3c4444a0761f443e5feaf6ff3b8a559c6d0bc1631d8f.webp)
- [Paris FC](https://cdn.pitchapi.dev/images/teams/b9cad4d256831ccc0a700cc4a5c7f246a0937745dc14fe981517d735f3be7472.webp)
- [Tottenham Hotspur](https://cdn.pitchapi.dev/images/teams/00b0e0e6c36a26b40a6526b0a180ff5b136c5a6b6510bd3d73e2e17d38c9aa9d.webp)
- [Marseille](https://cdn.pitchapi.dev/images/teams/10ec6fe14a73f5994c3b2570231e34cd8884232163027b8a423fe45957045ffd.webp)
- [Werder Bremen](https://cdn.pitchapi.dev/images/teams/9d49871d125a1287776ac7b6707f594a67dcb299298a7ca069c68dd3863cb861.webp)
- [Genoa](https://cdn.pitchapi.dev/images/teams/c303d188af518260d4e49f3708493f3324c501752d19c0fb26d49214af885f4d.webp)
