export async function PATCH(request: Request) {
  const url = new URL(request.url);
  const parts = url.pathname.split('/');
  const landmarkId = parts[parts.length - 1] || '';
  const body: any = await request.json().catch(() => ({}));

  return Response.json(
    {
      success: true,
      stateless: true,
      landmark_id: landmarkId,
      x: body?.x,
      y: body?.y,
    },
    { status: 200 }
  );
}
