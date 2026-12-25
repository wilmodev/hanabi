import { episodeResponse } from "@/lib/anikoto";
import { getEpisodeEmbed } from "@/lib/anikoto-server";

/**
 * GET /api/anikoto/{anilistId}/{episode}
 * 200 { anilistId, episode, anikotoId, episodeEmbedId }
 * 400 invalid ids · 404 not in animesdb or no such episode · 502 database or Anikoto API failure
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/anikoto/[anilistId]/[episode]">,
) {
  const { anilistId, episode } = await ctx.params;
  return episodeResponse(anilistId, episode, getEpisodeEmbed);
}
