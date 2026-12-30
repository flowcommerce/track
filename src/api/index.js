import { TrackingsResource } from '@flowio/api-sdk';

// api-sdk rejects when an error response has an empty body and no readable Content-Length,
// which would hide the response status.
function withSafeJson(response) {
  const parseJson = response.json.bind(response);
  return Object.defineProperty(response, 'json', {
    value: () => parseJson().catch(() => undefined),
  });
}

const trackings = new TrackingsResource({
  fetch: (url, options) => fetch(url, options).then(withSafeJson),
});

export default { trackings };
