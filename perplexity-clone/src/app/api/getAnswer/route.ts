import { NextRequest } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { question, sources } = await request.json();

    // Use Tavily content directly (no web scraping)
    const context = sources
      .map((source: any, index: number) => 
        `Source ${index + 1} - ${source.title}:\n${source.content}`
      )
      .join('\n\n---\n\n');

    const prompt = `You are a helpful AI assistant.

Question: ${question}

Sources:
${context}

Provide a comprehensive answer based on the sources above.`;

    const stream = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      stream: true,
      max_tokens: 1024,
      temperature: 0.5,
    });

    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || '';
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response('Error generating answer', { status: 500 });
  }
}