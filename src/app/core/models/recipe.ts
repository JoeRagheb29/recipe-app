import { Timestamp } from '@angular/fire/firestore';

export const CUISINES = ['Italian', 'Mediterranean', 'Mexican', 'American'] as const;
export const UNITS = ['g', 'kg', 'ml', 'l', 'cup', 'tbsp', 'tsp', 'none'] as const;
export const CATEGORIES = ['Produce', 'Meat & seafood', 'Pantry', 'Dairy'] as const;

export type Cuisine = (typeof CUISINES)[number];
export type Unit = (typeof UNITS)[number];
export type Category = (typeof CATEGORIES)[number];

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
