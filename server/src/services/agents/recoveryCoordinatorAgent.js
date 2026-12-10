import { RECOVERY_STAGES } from '../../models/RecoveryCase.js';

export function buildCoordinatorSuggestion(recoveryCase, foundItem) {
  const stage = recoveryCase.currentStage;
  const storage = foundItem?.storageLocation || 'Central Security & Lost Property Desk';

  switch (stage) {
    case 'Potential Match Found':
      return 'Initiate Ownership Verification so private distinguishing features can be validated safely.';
    case 'Ownership Verification':
      return 'Verification submitted. Waiting for authorized finder or administrator review before unlocking handover.';
    case 'Finder Confirmation':
      return `Ownership approved. Coordinate a daytime pickup at ${storage} and generate a handover confirmation code.`;
    case 'Collection Scheduled':
      return `Pickup scheduled at ${recoveryCase.collectionDetails?.pickupPoint || storage}. Both claimant and finder/admin must confirm handover to close the case.`;
    case 'Item Successfully Recovered':
      return 'Recovery completed and confirmed by all parties. Case archived safely.';
    default:
      return `Monitor progress at ${RECOVERY_STAGES[recoveryCase.currentStageIndex] || stage}.`;
  }
}

export async function runRecoveryCoordinatorAgent(recoveryCase, foundItem) {
  const suggestion = buildCoordinatorSuggestion(recoveryCase, foundItem);
  recoveryCase.coordinatorSuggestion = suggestion;
  await recoveryCase.save();

  return {
    engineSource: 'fallback-deterministic',
    summary: `Updated recovery coordination plan for stage "${recoveryCase.currentStage}"`,
    suggestion,
  };
}
