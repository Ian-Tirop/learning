// Editorial picks (Start here shelf, community pick, writing prompts) and
// the aggregate "readers asked for" topic counts. See api/admin/[action].js
// (curation) and api/inbox/[action].js (requested-topics).
import { api } from '../lib/apiClient'

export function getCuration() {
  return api.get('/api/admin/curation').then((data) => data.curation)
}

export function saveCuration(curation) {
  return api.post('/api/admin/curation', curation).then((data) => data.curation)
}

export function getRequestedTopics() {
  return api.get('/api/inbox/requested-topics').then((data) => data.topics)
}
