import { gql } from '@apollo/client/core';
import { ApolloWrapper } from './graphclient.js';

const QUERY = gql`
  query TournamentRecap($tournamentId: String!, $limit: Int, $offset: Int) {
    tournamentRecap(
      tournamentId: $tournamentId
      limit: $limit
      offset: $offset
    ) {
      tournamentId
      durationDate
      courses {
        id
        image
        name
        city
        state
        country
        par
        yardage
      }
    }
  }
`;

export const qlGetCourseDetails = async (tournamentId: string) => {
  const client = new ApolloWrapper();

  const query = await client.query({
    operationName: 'TournamentRecap',
    variables: {
      tournamentId: tournamentId,
      limit: 20,
    },
    query: QUERY,
  });

  return query;
};
