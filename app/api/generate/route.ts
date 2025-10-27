import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, imageBase64, changeColor, removePlate, changeLocation, newColor, newLocation, userId } = await request.json()

    console.log('Generate API called with:', {
      imageUrl,
      hasBase64: !!imageBase64,
      changeColor,
      removePlate,
      changeLocation,
      newColor,
      newLocation,
      userId
    })

    // Check generation limit
    const { data: existingGenerations, error: countError } = await supabase
      .from('generations')
      .select('id')
      .eq('user_id', userId)

    if (countError) {
      console.error('Count error:', countError)
      return NextResponse.json({
        error: 'Failed to check generation limit',
        details: countError.message
      }, { status: 500 })
    }

    console.log('Existing generations count:', existingGenerations?.length || 0)

    if (existingGenerations && existingGenerations.length >= 5) {
      return NextResponse.json({ error: 'Generation limit reached' }, { status: 403 })
    }

    // Build conversational prompt based on selected operations
    const operations: string[] = []
    const operationTypes: string[] = []

    if (changeColor) {
      operations.push(`change only the car's color to ${newColor}`)
      operationTypes.push('color_change')
    }
    if (removePlate) {
      operations.push('remove or completely blur the license plate')
      operationTypes.push('remove_plate')
    }
    if (changeLocation) {
      operations.push(`change only the background to ${newLocation}`)
      operationTypes.push('change_location')
    }

    const fullPrompt = `Using the provided car image, please ${operations.join(', and ')}. Keep the exact same car model, angle, pose, and all other details unchanged. Make the edits look photorealistic and natural.`

    console.log('Prompt:', fullPrompt)
    console.log('Calling OpenRouter API...')
    console.log('Image URL being sent:', (imageBase64 || imageUrl).substring(0, 100) + '...')

    const requestBody = {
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
                url: imageBase64 || imageUrl
              }
            }
          ]
        }
      ],
      modalities: ['image', 'text']
    }

    console.log('Request body structure:', JSON.stringify(requestBody, null, 2).substring(0, 500))

    // Call OpenRouter API with Gemini
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error('OpenRouter API error:', errorData)
      return NextResponse.json({
        error: 'OpenRouter API failed',
        details: errorData
      }, { status: 500 })
    }

    const data = await response.json()
    console.log('OpenRouter response:', JSON.stringify(data, null, 2))

    // Extract the generated image from the response
    // Gemini 2.5 Flash Image returns images in the 'images' field
    const images = data.choices[0]?.message?.images
    let generatedImageUrl = imageUrl

    if (images && images.length > 0) {
      console.log('Generated image found in images array')
      const firstImage = images[0]

      // Images can be either strings or objects with url/data property
      if (typeof firstImage === 'string') {
        generatedImageUrl = firstImage
        console.log('Image is a string')
      } else if (typeof firstImage === 'object' && firstImage !== null) {
        // Get all possible string values from the object
        const possibleKeys = Object.keys(firstImage)
        console.log('Image is an object with keys:', possibleKeys)

        // Try common image property names first
        const imageData = firstImage.url || firstImage.data || firstImage.base64 ||
                         firstImage.image_url || firstImage.b64_json

        if (typeof imageData === 'string') {
          generatedImageUrl = imageData.startsWith('data:image') ? imageData : `data:image/png;base64,${imageData}`
          console.log('Found image data, length:', imageData.length)
        } else if (typeof imageData === 'object' && imageData !== null) {
          // If it's still an object, try to extract the actual base64 string
          const innerData = imageData.url || imageData.data || imageData.base64
          if (typeof innerData === 'string') {
            generatedImageUrl = innerData.startsWith('data:image') ? innerData : `data:image/png;base64,${innerData}`
            console.log('Found nested image data, length:', innerData.length)
          }
        }
      }

      console.log('Final image type:', typeof generatedImageUrl)
      console.log('Is valid base64?', typeof generatedImageUrl === 'string' && generatedImageUrl.includes('base64'))
    } else {
      // Fallback: check content field
      const content = data.choices[0]?.message?.content
      if (content && typeof content === 'string' && content.startsWith('data:image')) {
        generatedImageUrl = content
        console.log('Generated image found in content field')
      } else {
        console.log('WARNING: No image generated. Response content:', content)
        return NextResponse.json({
          error: 'Failed to generate image',
          details: 'Model returned text instead of image'
        }, { status: 500 })
      }
    }

    console.log('Final generated image URL:', typeof generatedImageUrl === 'string' ? generatedImageUrl.substring(0, 100) + '...' : 'Not a string!')

    // Validate that we have a valid image URL
    if (typeof generatedImageUrl !== 'string' || (!generatedImageUrl.startsWith('data:image') && !generatedImageUrl.startsWith('http'))) {
      console.error('Invalid generated image URL:', typeof generatedImageUrl, generatedImageUrl)
      return NextResponse.json({
        error: 'Failed to extract generated image',
        details: 'Image extraction returned invalid data type'
      }, { status: 500 })
    }

    // Save generation to database
    const promptDetails: string[] = []
    if (changeColor) promptDetails.push(`Color: ${newColor}`)
    if (removePlate) promptDetails.push('Remove plate: Yes')
    if (changeLocation) promptDetails.push(`Location: ${newLocation}`)

    const { data: generation, error: dbError } = await supabase
      .from('generations')
      .insert({
        user_id: userId,
        original_image_url: imageUrl,
        generated_image_url: generatedImageUrl,
        operation_type: operationTypes.join(', '),
        prompt: promptDetails.join(', '),
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json({
        error: 'Failed to save generation',
        details: dbError.message
      }, { status: 500 })
    }

    console.log('Generation saved successfully:', generation.id)

    return NextResponse.json({
      generatedImageUrl,
      generation,
    })
  } catch (error) {
    console.error('Error in generate API:', error)
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}
