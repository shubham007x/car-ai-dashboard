'use client'

import { Generation } from '@/lib/types'
import { useState } from 'react'

type Props = {
  generations: Generation[]
  userId: string
  onRegenerate: () => void
}

export default function GenerationsGallery({ generations, userId, onRegenerate }: Props) {
  const [selectedGeneration, setSelectedGeneration] = useState<Generation | null>(null)
  const [regeneratePrompt, setRegeneratePrompt] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegenerate = async () => {
    if (!selectedGeneration || !regeneratePrompt) return

    setLoading(true)
    try {
      const response = await fetch('/api/regenerate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          generationId: selectedGeneration.id,
          feedback: regeneratePrompt,
          userId,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to regenerate image')
      }

      alert('Image regenerated successfully!')
      setSelectedGeneration(null)
      setRegeneratePrompt('')
      onRegenerate()
    } catch (error) {
      console.error('Error:', error)
      alert('Failed to regenerate image. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (generations.length === 0) {
    return null
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Your Gallery</h2>
            <p className="text-gray-600">{generations.length} {generations.length === 1 ? 'generation' : 'generations'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {generations.map((generation) => (
          <div key={generation.id} className="group bg-gradient-to-br from-gray-50 to-white border-2 border-gray-200 rounded-2xl overflow-hidden hover:border-purple-300 hover:shadow-2xl transition-all duration-300">
            <div className="aspect-video relative overflow-hidden">
              <img
                src={generation.generated_image_url}
                alt="Generated car"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <span className="text-xs font-bold text-gray-900">
                  {new Date(generation.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-3">
                {generation.operation_type.includes('color') && (
                  <span className="px-2 py-1 bg-gradient-to-r from-red-100 to-blue-100 text-blue-700 text-xs font-bold rounded-md">
                    Color
                  </span>
                )}
                {generation.operation_type.includes('plate') && (
                  <span className="px-2 py-1 bg-gradient-to-r from-green-100 to-teal-100 text-green-700 text-xs font-bold rounded-md">
                    Plate
                  </span>
                )}
                {generation.operation_type.includes('location') && (
                  <span className="px-2 py-1 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 text-xs font-bold rounded-md">
                    Location
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-700 mb-4 line-clamp-2">
                {generation.prompt}
              </div>
              <button
                onClick={() => setSelectedGeneration(generation)}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-gray-100 to-gray-50 text-gray-900 font-semibold rounded-xl hover:from-purple-600 hover:to-blue-600 hover:text-white transition-all duration-300 border border-gray-200 hover:border-transparent hover:shadow-lg group/btn flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4 group-hover/btn:rotate-180 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Regenerate
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedGeneration && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-8 shadow-2xl transform animate-slideUp">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-900">
                  Refine Your Image
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedGeneration(null)
                  setRegeneratePrompt('')
                }}
                className="w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-6">
              <div className="relative rounded-2xl overflow-hidden shadow-xl border-2 border-gray-200">
                <img
                  src={selectedGeneration.generated_image_url}
                  alt="Selected generation"
                  className="w-full h-auto"
                />
              </div>
            </div>

            <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl border border-blue-100">
              <div className="text-sm text-gray-600 mb-2 font-medium">Original transformations:</div>
              <div className="flex flex-wrap gap-2">
                {selectedGeneration.operation_type.includes('color') && (
                  <span className="px-3 py-1 bg-white text-blue-700 text-sm font-bold rounded-lg shadow-sm">
                    Color Changed
                  </span>
                )}
                {selectedGeneration.operation_type.includes('plate') && (
                  <span className="px-3 py-1 bg-white text-green-700 text-sm font-bold rounded-lg shadow-sm">
                    Plate Removed
                  </span>
                )}
                {selectedGeneration.operation_type.includes('location') && (
                  <span className="px-3 py-1 bg-white text-purple-700 text-sm font-bold rounded-lg shadow-sm">
                    Location Changed
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-700 mt-2">
                <span className="font-medium">Details:</span> {selectedGeneration.prompt}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                What would you like to improve?
              </label>
              <textarea
                value={regeneratePrompt}
                onChange={(e) => setRegeneratePrompt(e.target.value)}
                placeholder="e.g., make the color darker, adjust the lighting, change to a different angle, etc."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all text-gray-900 placeholder:text-gray-400"
                rows={4}
                required
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleRegenerate}
                disabled={loading || !regeneratePrompt}
                className="flex-1 py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-purple-600 disabled:hover:to-pink-600 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Regenerating...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Regenerate with Changes
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  setSelectedGeneration(null)
                  setRegeneratePrompt('')
                }}
                className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
