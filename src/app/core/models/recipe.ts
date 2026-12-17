import { Timestamp } from '@angular/fire/firestore';

export type Cuisine = 'Italian' | 'Mediterranean' | 'Mexican' | 'American';
export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'cup' | 'tbsp' | 'tsp' | 'none';
export type Category = 'Produce' | 'Meat & seafood' | 'Pantry' | 'Dairy';

export const CUISINES: Cuisine[] = ['Italian', 'Mediterranean', 'Mexican', 'American'];
export const UNITS: Unit[] = ['g', 'kg', 'ml', 'l', 'cup', 'tbsp', 'tsp', 'none'];
export const CATEGORIES: Category[] = ['Produce', 'Meat & seafood', 'Pantry', 'Dairy'];

export interface Ingredient {
  name: string;
  amount: number;
  unit: Unit;
  category: Category | null;
}

export interface Nutrition {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
}

export interface Recipe {
  id?: string;
  title: string;
  description: string;
  cuisine: Cuisine;
  cookingTime: number;
  imageUrl: string | null;
  ingredients: Ingredient[];
  steps: string[];
  nutrition: Nutrition;
  authorId: string;
  authorName: string;
  authorPhotoURL: string | null;
  likesCount: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt: Timestamp;
}

export interface RecipeInput {
  title: string;
  description: string;
  cuisine: Cuisine;
  cookingTime: number;
  imageUrl: string | null;
  ingredients: Ingredient[];
  steps: string[];
  nutrition: Nutrition;
}
