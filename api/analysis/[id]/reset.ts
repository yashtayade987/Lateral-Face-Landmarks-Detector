export async function POST() {
  return Response.json({ success: true, stateless: true }, { status: 200 });
}
