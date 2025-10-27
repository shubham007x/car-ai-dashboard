export type Generation = {
  id: string
  user_id: string
  original_image_url: string
  generated_image_url: string
  operation_type: 'color_change' | 'remove_plate' | 'change_location'
  prompt: string
  created_at: string
}
