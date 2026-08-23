import { subscribe, type AppEvent } from "@/lib/events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Kept for backwards compatibility. Vercel clients use polling via useRealtime.
export const maxDuration = 60;

export async function GET() {
  const encoder = new TextEncoder();
  let unsubscribed = false;

  const transformStream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`)
      );

      const unsubscribe = subscribe((event: AppEvent) => {
        if (unsubscribed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          );
        } catch {
          // stream might be closed
        }
      });

      // Clean up after 1 hour or on error
      this.cancel = () => {
        unsubscribed = true;
        unsubscribe();
      };
    },
    cancel() {
      unsubscribed = true;
    },
  });

  return new Response(transformStream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
