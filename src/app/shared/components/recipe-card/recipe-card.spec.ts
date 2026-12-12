import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Timestamp } from '@angular/fire/firestore';
import { provideRouter } from '@angular/router';
import { Recipe } from '../../../core/models/recipe';
import { SharedModule } from '../../shared-module';
import { RecipeCard } from './recipe-card';

describe('RecipeCard', () => {
  let component: RecipeCard;
  let fixture: ComponentFixture<RecipeCard>;

  const sampleRecipe: Recipe = {
    id: 'r1',
    title: 'Creamy Gnocchi',
    description: 'Warm pasta',
    cuisine: 'Italian',
    cookingTime: 25,
    imageUrl: null,
    ingredients: [{ name: 'Gnocchi', amount: 400, unit: 'g', category: 'Pantry' }],
    steps: ['Boil and serve.'],
    nutrition: { calories: null, protein: null, carbs: null, fat: null },
    authorId: 'u1',
    authorName: 'Chef Ana',
    authorPhotoURL: null,
    likesCount: 3,
    ratingAvg: 4.5,
    ratingCount: 2,
    createdAt: Timestamp.now(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedModule],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipe', sampleRecipe);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Creamy Gnocchi');
  });
});
