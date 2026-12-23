import { RESUME } from '../data/resume';

// Built to /resume.json: the "resume_json" output of the deploy.
export function GET() {
  return new Response(JSON.stringify(RESUME, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
