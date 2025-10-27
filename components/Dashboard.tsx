'use client'

import { supabase } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Generation } from '@/lib/types'
import ImageGenerator from './ImageGenerator'
import GenerationsGallery from './GenerationsGallery'

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [generations, setGenerations] = useState<Generation[]>([])
  const [generationCount, setGenerationCount] = useState(0)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchGenerations(session.user.id)
      }
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchGenerations(session.user.id)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchGenerations = async (userId: string) => {
    const { data, error } = await supabase
      .from('generations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching generations:', error)
      return
    }

    setGenerations(data || [])
    setGenerationCount(data?.length || 0)
  }

  const handleGenerationComplete = () => {
    if (user) {
      fetchGenerations(user.id)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-10">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent mb-3">
              Your AI Studio
            </h1>
            <p className="text-gray-600 text-lg">
              Create stunning car transformations with AI
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white rounded-2xl shadow-md px-6 py-4 border border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">Generations</p>
              <p className="text-2xl font-bold text-gray-900">
                {generationCount}<span className="text-gray-400">/5</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {generationCount >= 5 ? (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-8 mb-8 shadow-lg">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-amber-900 mb-2">
                Generation Limit Reached
              </h2>
              <p className="text-amber-800 leading-relaxed">
                You've used all 5 generations for your account. You can still view and regenerate your previous images below.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <ImageGenerator
          userId={user.id}
          onComplete={handleGenerationComplete}
          remainingGenerations={5 - generationCount}
        />
      )}

      <GenerationsGallery
        generations={generations}
        userId={user.id}
        onRegenerate={handleGenerationComplete}
      />
    </div>
  )
}
