# TourData - PGA Tour Data API

This exposes an API which fetches PGA Tour Tournament data. Player rankings, Seasons, Tournaments. You can view the API in the running server by accessing the Swagger UI at (http://localhost:3001/explorer)

## Configuration

### Enviroment variables:

`env.example` shows the required environment variables and their format. You will need valid AWS credentials to access the S3 bucket for saving and retreieving archived stats.

`NO_ARCHIVE`

- if set, the server will skip archiving data to S3 bucket. Can be useful for testing as every restart will kick off an archive operation.

## Testing and test files

/tests/curl

- sample CURL commands against the pga tour api

/tests/pgatour

- stand alone test files that exercise the tourdata API which in turn calls the PGA Tour API

## NestJS Details

This project was rebuilt in late 2026 using the NestJS framework and TypeScript from the original Loopback/Javascript implementation.

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```
