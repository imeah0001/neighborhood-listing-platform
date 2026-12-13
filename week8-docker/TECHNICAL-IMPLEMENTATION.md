# Week 8 Technical Implementation

Student: Ihsan Meah
Course: CIS 3610
Team: E - Echo
Date: December 12, 2026

## Project Overview

The Neighborhood Listing Platform provides responsive property search, saved favorites and contextual sponsored content.

## Implementation Plan

| Phase | Objectives | Implementation |
|---|---|---|
| Week 1 | Architecture and database | Docker, PostgreSQL, Express and seeded property records |
| Week 2 | Accessible frontend | React, TypeScript, Tailwind, property cards, sponsor banner and search filters |
| Week 3 | Integration | REST endpoints, URL filters, favorites, loading and error states |
| Week 4 | Release verification | Security hardening, resilience testing, accessibility and CI/CD |

These phases describe the implementation plan rather than four separately verified weeks of work.

## Architecture

Browser -> NGINX -> Express API -> PostgreSQL
                         |
                     Redis/BullMQ

The Week 8 application is isolated from the earlier Next.js implementation.

## Implemented Features

- Responsive property listing grid.
- Minimum price and property type filtering.
- URL query synchronization.
- Persistent browser-local favorites.
- Accessible search labels, headings and status announcements.
- ZIP-based sponsor selection and disclosed sponsored content.
- Loading, empty and error states.
- Keyboard-accessible recovery controls.
- PostgreSQL persistence and health checks.
- Multi-stage Docker builds.
- Automated GitHub Actions release checks.

## Verification

- 13 API integration tests passed.
- 9 browser tests passed.
- 2 browser chaos tests passed.
- Security smoke checks passed.
- Database backup and restoration passed.
- Lighthouse: Performance 92, Accessibility 100, Best Practices 100, SEO 92.
- Automated axe audit found zero tested accessibility violations.
- GitHub checks passed at commit da02826.

## Limitations

The listings and sponsor are fictional demonstration records.
The frontend uses esbuild and TypeScript rather than Vite.
TypeScript contracts are maintained in the client.
Live MLS credentials and production ingestion are not configured.
Manual VoiceOver testing was not performed.
Permanent cloud hosting and real commercial lead routing remain future work.

## Links

Repository: https://github.com/imeah0001/neighborhood-listing-platform

Pull request: https://github.com/imeah0001/neighborhood-listing-platform/pull/11

Temporary HTTPS demonstration:
https://orange-dollop-p7wr5rxvqxvp3rqq4-8080.app.github.dev

The demonstration depends on an active Codespace.
