import { getRoboflowEnvConfig, isRoboflowConfigured } from '../_lib/roboflow.js';

export async function GET() {
  const cfg = getRoboflowEnvConfig();
  return Response.json(
    {
      is_configured: isRoboflowConfigured(cfg),
      api_url: cfg.apiUrl,
      workspace_name: cfg.workspaceName,
      workflow_id: cfg.workflowId,
      model_id: cfg.modelId,
      model_version: cfg.modelVersion,
      confidence_threshold: cfg.confidenceThreshold,
    },
    { status: 200 }
  );
}
