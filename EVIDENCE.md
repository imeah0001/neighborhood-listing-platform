
# Week 8 Capstone Evidence

Student: Ihsan Meah | CIS 3610 | Team E - Echo

## Verified Results

| Verification | Result | Evidence under week8-docker/evidence |
|---|---|---|
| API integration | 13 passed | api-tests.txt |
| Browser tests | 9 passed | browser-tests.txt |
| Security audit | Passed | security-tests.txt |
| Database recovery | Passed | database-recovered.png |
| Image fallback | Passed | broken-image.png |
| BullMQ failure handling | 3 total attempts | queue-result.txt |
| Retry backoff | 2118 ms, 4024 ms | retry-timing.txt |
| Data integrity | Unchanged | data-integrity.txt |
| Backup and restoration | Identical data | backup-restore.txt |
| Accessibility tree | Passed | accessibility-tree.txt |
| Lighthouse | 92/100/100/92 | lighthouse.json |
| Production containers | Healthy | production-containers.txt |
| Public HTTPS health | Connected | public-demo.txt |

## Chaos and Resilience Drill Log

1. PostgreSQL was stopped while the frontend was running.
2. The application displayed an accessible service error while preserving search controls.
3. PostgreSQL was restarted and keyboard activation of Retry Connection recovered the property listings without a browser refresh.
4. A property image URL was deliberately corrupted. The fallback retained its alternative text and 16:9 aspect ratio. The original URL was restored.
5. A simulated RESO endpoint returned HTTP 500. BullMQ attempted the job three times using exponential backoff.
6. The failed job was retained in Redis. Property data remained identical before and after the failure.

Manual VoiceOver testing was not performed. Playwright accessibility-tree inspection, keyboard tests and axe auditing were used as automated alternatives.

## AI Collaboration Log

AI tool: ChatGPT

- Assisted with database migration, REST API implementation and validation.
- Assisted with accessible React components and automated browser tests.
- Reviewed security controls and container isolation.
- Diagnosed BullMQ's Redis connection failure and recommended an explicit ioredis client.
- Reviewed CI errors and separated the existing Next.js build configuration from the Week 8 application.
- Assisted with backup verification and documentation.

The student executed commands and supplied terminal results and screenshots. Test claims are based on those observed results. A separate independent AI review has not been recorded.

## Release Status

Pull request #11 passed all five displayed checks at commit da02826. Subsequent documentation commits require their own CI verification.

The production-style Docker stack was demonstrated through a public Codespaces HTTPS port. Permanent cloud VM deployment has not been completed.
