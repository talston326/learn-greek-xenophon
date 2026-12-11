import {createHash} from 'node:crypto';

// Cache validity follows the private models and grading instructions. Activity
// revisions remain stable so previously earned completion and grades survive.
export function translationContentVersion(questions: unknown[], instructions: string): string {
  return createHash('sha256').update(JSON.stringify({questions,instructions})).digest('hex');
}
