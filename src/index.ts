import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { TMDBCredit, TMDBCreditsResponse, TMDBSearchResponse } from "./types/tmdb";

// Add interfaces for actor connections
interface TMDBCastMember {
  id: number;
  name: string;
  profile_path: string | null;
  // Add other properties from the cast member if needed
}

interface TMDBFullCreditsResponse {
  id: number;
  cast: TMDBCastMember[];
  // Add other properties if needed
}

interface TMDBActor {
  id: number;
  name: string;
  profile_path: string | null;
}

interface CoStarData {
  id: number;
  name: string;
  profile_path: string | null;
  sharedWorks: Array<{
    id: number;
    title: string;
    type: 'movie' | 'tv';
    year: string;
  }>;
}

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors());
app.use(express.json());

const apiKey = process.env.TMDB_API_KEY;




// Example route
app.get("/", (req: Request, res: Response) => {
  res.send("Hello from Actor Graph Backend!");
});

// Example movies route
app.get("/api/search-actor", async(req: Request, res: Response) => {
  const actorName = req.query.name;
  if (!actorName || typeof actorName !== "string") {
    return res.status(400).json({ error: "Missing actor name" });
  }
  try {
    const response = await fetch(
      `https://api.themoviedb.org/3/search/person?api_key=${apiKey}&query=${encodeURIComponent(actorName)}`
    );
    const data =  (await response.json() as TMDBSearchResponse);
    const actor = data.results[0];
    //const [movieRes, tvRes] = await Promise.all([
      //fetch(`https://api.themoviedb.org/3/person/${actor.id}/movie_credits?api_key=${apiKey}`),
      //fetch(`https://api.themoviedb.org/3/person/${actor.id}/tv_credits?api_key=${apiKey}`)
    //]);
    //const movies = await movieRes.json() as TMDBCreditsResponse;
    //const tvShows = await tvRes.json() as TMDBCreditsResponse;
    const actorId = {
      id: actor.id,
    };
   res.json(actorId);
  } catch {
    return res.status(500).json({ error: "internal server error" });
  }
});

app.get("/api/actor-connections", async (req: Request, res: Response) => {
  const actorId = req.query.actorId;
  const mediaFilter = req.query.mediaType;
  if (!actorId || typeof actorId !== "string") {
    return res.status(400).json({ error: "Missing actor ID" });
  }

  try {
    const allCoStars = new Map<string, CoStarData>();
    const actorRes = await fetch(`https://api.themoviedb.org/3/person/${actorId}?api_key=${apiKey}`)
    //const actor = await actorRes.json() as TMDBActor;
    const [movieCreditsRes, tvCreditsRes] = await Promise.all([
      mediaFilter !== 'tv' ?fetch(`https://api.themoviedb.org/3/person/${actorId}/movie_credits?api_key=${apiKey}`) : Promise.resolve(null),
      mediaFilter !== 'movie' ?fetch(`https://api.themoviedb.org/3/person/${actorId}/tv_credits?api_key=${apiKey}`) : Promise.resolve(null)
    ]);
    
    const movieCredits = movieCreditsRes !== null ? await movieCreditsRes.json() as TMDBCreditsResponse : null;
    const tvCredits = tvCreditsRes !== null ? await tvCreditsRes.json() as TMDBCreditsResponse : null;

    const processCredits = async (credits: TMDBCredit[], type: 'movie' | 'tv') => {
      for (const credit of credits) {
        const creditsRes = await fetch(
          `https://api.themoviedb.org/3/${type}/${credit.id}/credits?api_key=${apiKey}`
        );
        const creditsData = await creditsRes.json() as TMDBFullCreditsResponse;
        const isMainActorInCast = creditsData.cast.some(
          castMember => castMember.id.toString() === actorId
        );
    
        if (isMainActorInCast) {
          creditsData.cast.forEach((coStar: TMDBCastMember) => {
            if (coStar.id.toString() !== actorId) { // Skip the main actor
              const existing = allCoStars.get(coStar.id.toString()) || {
                id: coStar.id,
                name: coStar.name,
                profile_path: coStar.profile_path,
                sharedWorks: []
              } as CoStarData;
              
              existing.sharedWorks.push({
                id: credit.id,
                title: credit.title || credit.name || 'Untitled',
                type,
                year: (credit.release_date || credit.first_air_date || '').split('-')[0] || 'N/A'
              });
              
              allCoStars.set(coStar.id.toString(), existing);
            }
          });
        }
      }
    };

    // Process both movies and TV shows
    if(movieCredits) {
      await processCredits(movieCredits.cast, 'movie');
    }
    if(tvCredits) {
      await processCredits(tvCredits.cast, 'tv');
    }

    const topCoStars = Array.from(allCoStars.values())
      .sort((a, b) => b.sharedWorks.length - a.sharedWorks.length)
      .slice(0, 20);

    const actor = await actorRes.json() as TMDBActor;
    res.json({
      actor: {
        id: actorId,
        profile_path: actor.profile_path,
        connections: topCoStars,
        name: actor.name,
      }
    });

  } catch (error) {
    console.error('Error generating actor connections:', error);
    res.status(500).json({ error: "Failed to generate actor connections" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
