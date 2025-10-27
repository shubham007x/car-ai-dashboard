'use client'

import { supabase } from '@/lib/supabase'
import { useState } from 'react'

type Props = {
  userId: string
  onComplete: () => void
  remainingGenerations: number
}

export default function ImageGenerator({ userId, onComplete, remainingGenerations }: Props) {
  const [image, setImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [changeColor, setChangeColor] = useState(false)
  const [removePlate, setRemovePlate] = useState(false)
  const [changeLocation, setChangeLocation] = useState(false)
  const [newColor, setNewColor] = useState('')
  const [newLocation, setNewLocation] = useState('')
  const [loading, setLoading] = useState(false)
  const [generatedImage, setGeneratedImage] = useState<string | null>(null)

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImage(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!image) return
    if (changeColor && !newColor) return
    if (changeLocation && !newLocation) return
    if (!changeColor && !removePlate && !changeLocation) {
      alert('Please select at least one operation')
      return
    }

    setLoading(true)
    try {
      // Convert image to JPEG base64 (more compatible than AVIF/WEBP)
      const imageBase64 = await new Promise<string>((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Failed to get canvas context'))
            return
          }
          ctx.drawImage(img, 0, 0)
          resolve(canvas.toDataURL('image/jpeg', 0.95))
        }
        img.onerror = reject
        img.src = URL.createObjectURL(image)
      })

      // Upload original image to Supabase Storage for record keeping
      const fileName = `${userId}/${Date.now()}-${image.name}`
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('car-images')
        .upload(fileName, image)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('car-images')
        .getPublicUrl(fileName)

      // Call API route to generate image
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageUrl: publicUrl,
          imageBase64,
          changeColor,
          removePlate,
          changeLocation,
          newColor: changeColor ? newColor : undefined,
          newLocation: changeLocation ? newLocation : undefined,
          userId,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate image')
      }

      const data = await response.json()
      setGeneratedImage(data.generatedImageUrl)
      onComplete()
    } catch (error) {
      console.error('Error:', error)
      alert('Failed to generate image. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setImage(null)
    setImagePreview(null)
    setChangeColor(false)
    setRemovePlate(false)
    setChangeLocation(false)
    setNewColor('')
    setNewLocation('')
    setGeneratedImage(null)
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 mb-10 border border-gray-100">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Create New Generation</h2>
          <p className="text-gray-600">Upload a car photo and transform it with AI</p>
        </div>
      </div>

      {generatedImage ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                <h3 className="text-lg font-bold text-gray-900">Original</h3>
              </div>
              <div className="relative rounded-2xl overflow-hidden shadow-lg border-2 border-gray-200 group">
                <img
                  src={imagePreview!}
                  alt="Original"
                  className="w-full h-auto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"></div>
                <h3 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">AI Generated</h3>
              </div>
              <div className="relative rounded-2xl overflow-hidden shadow-xl border-2 border-purple-200 group">
                <img
                  src={generatedImage}
                  alt="Generated"
                  className="w-full h-auto"
                />
                <div className="absolute top-4 right-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                  NEW
                </div>
              </div>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-[1.02] flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Generate Another Image ({remainingGenerations - 1} remaining)
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">1</span>
              Upload Car Photo
            </label>
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="block w-full text-sm text-gray-600 file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-gradient-to-r file:from-blue-600 file:to-purple-600 file:text-white hover:file:from-blue-700 hover:file:to-purple-700 file:cursor-pointer file:transition-all cursor-pointer border-2 border-dashed border-gray-300 rounded-xl p-4 hover:border-blue-400 transition-colors"
                required
              />
            </div>
            {imagePreview && (
              <div className="mt-6 relative rounded-2xl overflow-hidden shadow-lg border-2 border-gray-200 max-w-lg">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full h-auto"
                />
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm text-gray-900 text-xs font-bold px-3 py-1 rounded-lg shadow-md">
                  Preview
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">2</span>
              Choose Transformations (Select at least one)
            </label>
            <div className="space-y-4">
              {/* Change Color */}
              <div className={`border-2 ${changeColor ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white'} rounded-xl p-5 transition-all hover:border-blue-300 hover:shadow-md`}>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={changeColor}
                    onChange={(e) => setChangeColor(e.target.checked)}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <div className="ml-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-400 via-yellow-400 to-blue-400 flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 100-2 1 1 0 000 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486zM16 18H9.071l6-6H16a2 2 0 012 2v2a2 2 0 01-2 2z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div>
                      <span className="font-bold text-gray-900 block">Change Car Color</span>
                      <span className="text-sm text-gray-600">Transform the vehicle's paint</span>
                    </div>
                  </div>
                </label>
                {changeColor && (
                  <input
                    type="text"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    placeholder="e.g., glossy red, metallic blue, matte black"
                    className="mt-4 w-full px-4 py-3 border-2 border-gray-200 text-gray-900 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    required={changeColor}
                  />
                )}
              </div>

              {/* Remove Plate */}
              <div className={`border-2 ${removePlate ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'} rounded-xl p-5 transition-all hover:border-green-300 hover:shadow-md`}>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={removePlate}
                    onChange={(e) => setRemovePlate(e.target.checked)}
                    className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
                  />
                  <div className="ml-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-400 to-teal-400 flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <span className="font-bold text-gray-900 block">Remove License Plate</span>
                      <span className="text-sm text-gray-600">Automatically blur or remove</span>
                    </div>
                  </div>
                </label>
              </div>

              {/* Change Location */}
              <div className={`border-2 ${changeLocation ? 'border-purple-500 bg-purple-50' : 'border-gray-200 bg-white'} rounded-xl p-5 transition-all hover:border-purple-300 hover:shadow-md`}>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={changeLocation}
                    onChange={(e) => setChangeLocation(e.target.checked)}
                    className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                  />
                  <div className="ml-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <span className="font-bold text-gray-900 block">Change Location</span>
                      <span className="text-sm text-gray-600">Place in a new environment</span>
                    </div>
                  </div>
                </label>
                {changeLocation && (
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g., beach sunset, city street, mountain road"
                    className="mt-4 w-full px-4 py-3 border-2 border-gray-200 text-gray-900 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                    required={changeLocation}
                  />
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              !image ||
              (!changeColor && !removePlate && !changeLocation) ||
              (changeColor && !newColor) ||
              (changeLocation && !newLocation)
            }
            className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg disabled:hover:from-blue-600 disabled:hover:to-purple-600 transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Generating Magic...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Generate Image ({remainingGenerations} remaining)
              </>
            )}
          </button>
        </form>
      )}
    </div>
  )
}
