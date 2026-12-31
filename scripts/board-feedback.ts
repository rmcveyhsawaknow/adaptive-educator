// Puts one issue on the community board as soon as it arrives: NODE_ID=<id> node scripts/board-feedback.ts.
// .github/workflows/feedback.yml runs it. The next full run of project-board.ts fills in the other fields. It uses only
// Node, and nothing that a visitor wrote reaches it: only the id that GitHub gave the issue.
import { request, TITLE } from './project-board.ts'
import { REPOSITORY } from './wiki-status.ts'

const token = process.env.BOARD_TOKEN
const contentId = process.env.NODE_ID
if (!token)
  console.log(
    '::notice::There is no BOARD_TOKEN, so the board stays as it is. See docs/community-board.md.',
  )
else if (!contentId) throw new Error('NODE_ID is missing. It names the issue.')
else {
  const [login] = REPOSITORY.split('/')
  const { data } = await request<{
    data: { user: { projectsV2: { nodes: { id: string; title: string }[] } } }
  }>(token, '/graphql', {
    query: `query ($login: String!) { user(login: $login) { projectsV2(first: 100) { nodes { id title } } } }`,
    variables: { login },
  })
  const project = data.user.projectsV2.nodes.find(({ title }) => title === TITLE)
  if (!project) throw new Error(`There is no project named "${TITLE}".`)
  // An issue that is already there stays where it is.
  await request(token, '/graphql', {
    query: `mutation ($input: AddProjectV2ItemByIdInput!) { addProjectV2ItemById(input: $input) { clientMutationId } }`,
    variables: { input: { projectId: project.id, contentId } },
  })
  console.log('::notice::The issue is on the board.')
}
