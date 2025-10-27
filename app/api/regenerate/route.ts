import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const { generationId, feedback, userId } = await request.json()

    // Get the original generation
    const { data: originalGeneration, error: fetchError } = await supabase
      .from('generations')
      .select('*')
      .eq('id', generationId)
      .eq('user_id', userId)
      .single()

    if (fetchError || !originalGeneration) {
      return NextResponse.json({ error: 'Generation not found' }, { status: 404 })
    }

    // Build prompt with feedback
    const fullPrompt = `${originalGeneration.prompt}

Additional feedback/changes: ${feedback}

Please regenerate the image taking this feedback into account while maintaining all the original modifications (color change, removed license plate, and new location).`

    // Call OpenRouter API with Gemini
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-image',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: fullPrompt
              },
              {
                type: 'image_url',
                image_url: {
                  url: originalGeneration.original_image_url
                }
              }
            ]
          }
        ],
        modalities: ['image', 'text']
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error('OpenRouter API error:', errorData)
      return NextResponse.json({ error: 'Failed to regenerate image' }, { status: 500 })
    }

    const data = await response.json()

    // Extract the generated image from the response
    const images = data.choices[0]?.message?.images
    let regeneratedImageUrl = originalGeneration.generated_image_url

    if (images && images.length > 0) {
      const firstImage = images[0]

      if (typeof firstImage === 'string') {
        regeneratedImageUrl = firstImage
      } else if (typeof firstImage === 'object' && firstImage !== null) {
        const imageData = firstImage.url || firstImage.data || firstImage.base64 ||
                         firstImage.image_url || firstImage.b64_json

        if (typeof imageData === 'string') {
          regeneratedImageUrl = imageData.startsWith('data:image') ? imageData : `data:image/png;base64,${imageData}`
        } else if (typeof imageData === 'object' && imageData !== null) {
          const innerData = imageData.url || imageData.data || imageData.base64
          if (typeof innerData === 'string') {
            regeneratedImageUrl = innerData.startsWith('data:image') ? innerData : `data:image/png;base64,${innerData}`
          }
        }
      }
    } else {
      const content = data.choices[0]?.message?.content
      if (content && typeof content === 'string' && content.startsWith('data:image')) {
        regeneratedImageUrl = content
      }
    }

    // Update the generation with the new image
    const { error: updateError } = await supabase
      .from('generations')
      .update({
        generated_image_url: regeneratedImageUrl,
        prompt: `${originalGeneration.prompt} (Regenerated: ${feedback})`,
      })
      .eq('id', generationId)

    if (updateError) {
      console.error('Database error:', updateError)
      return NextResponse.json({ error: 'Failed to update generation' }, { status: 500 })
    }

    return NextResponse.json({
      regeneratedImageUrl,
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
