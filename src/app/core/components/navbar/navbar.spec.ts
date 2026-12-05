import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CoreModule } from '../../core-module';
import { AuthService } from '../../services/auth';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CoreModule],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { currentUser$: of(null), logout: () => of(void 0) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the public brandmark asset', () => {
    const logo = fixture.nativeElement.querySelector('img');

    expect(logo.getAttribute('src')).toBe('/Brandmark.png');
  });
});
