
# Week 8 Operations Runbook

## Start the Application

Clone the repository and check out feature/week8-capstone.

Enter week8-docker and create a private .env file using .env.example.
Generate separate strong random values for POSTGRES_PASSWORD and ADMIN_API_KEY.
Set FRONTEND_ORIGIN to the actual frontend origin.

Do not commit the populated .env file.

Run:

    docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d --wait

Verify:

    docker compose ps
    curl -fsS http://127.0.0.1:8080/api/health

The API, database and Redis must remain internal. Only the frontend should be exposed through HTTPS.

## Database Backup

From week8-docker:

    umask 077
    docker compose exec -T db pg_dump -U property -d property -Fc > backup.dump

Store backups securely outside the Git repository.

Restore into a separate recovery database first, using createdb and pg_restore. Compare property and sponsor records before approving a production restoration.

The December 12 backup drill restored both tables with identical data.

## RESO Sync Failure

The current worker uses a simulated upstream HTTP 500 endpoint.
An authorized administrator can trigger a test job using the protected POST /api/admin/trigger-sync endpoint.

BullMQ makes three total attempts with exponential delays and retains failed jobs.

Inspect:

    docker compose logs --tail=100 api

Do not expose administrative credentials or queue infrastructure.

A real MLS feed, licensing approval and scheduled ingestion are future deployment requirements.

## Recovery

If PostgreSQL is unavailable, inspect its container status and logs.
Restart the database service and verify the API health endpoint.
Users can select Retry Connection without reloading the browser.

## Rollback

Record the currently deployed commit and create a database backup.
Select a previously verified release commit in a separate deployment checkout.
Rebuild its containers and rerun health and accessibility checks.
Do not overwrite or downgrade database schema without reviewing migrations.

Application rollback has been documented but not independently executed against a permanent cloud environment.

## Release Gate

Require passing lint, production container build, API integration, browser accessibility and security checks before merging a release.

GitHub branch protection configuration must be confirmed separately.

## Public Demonstration

https://orange-dollop-p7wr5rxvqxvp3rqq4-8080.app.github.dev

This is temporary Codespaces hosting, not a permanent cloud VM.
