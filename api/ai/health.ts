import { getRoboflowEnvConfig, isRoboflowConfigured } from '../_lib/roboflow.js';

export async function GET() {
  const cfg = getRoboflowEnvConfig();
  return Response.json(
    {
      status: 'healthy',
      service: 'CephaMetrics AI Orthodontic Engine (Vercel Serverless)',
      version: '3.0.0',
      provider: 'roboflow',
      roboflow_configured: isRoboflowConfigured(cfg),
      model_configured: cfg.workflowId || cfg.modelId,
    },
    { status: 200 }
  );
}
