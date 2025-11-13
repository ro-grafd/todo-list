import {Injectable} from '@angular/core';
import {Observable, BehaviorSubject, throwError, of} from "rxjs";
import {tap, catchError, map} from "rxjs/operators";
import {HttpClient, HttpErrorResponse} from '@angular/common/http';

export interface Todo {
  id: number;
  task: string;
  priority: 1 | 2 | 3;
}

export interface TodoState {
  todos: Todo[];
  loading: Set<number>;
  errors: Map<number, string>;
}

@Injectable({
  providedIn: 'root'
})
export class TodoService {
  private readonly apiUrl = '/api/todos'; // Proxied to https://localhost:8099/api/todos
  
  private stateSubject = new BehaviorSubject<TodoState>({
    todos: [],
    loading: new Set<number>(),
    errors: new Map<number, string>()
  });

  // Public observables for components to subscribe to
  state$ = this.stateSubject.asObservable();
  todos$ = this.state$.pipe(map(state => state.todos));
  loading$ = this.state$.pipe(map(state => state.loading));
  errors$ = this.state$.pipe(map(state => state.errors));

  constructor(private http: HttpClient) {
    // Initialize with data load
    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.http.get<Todo[]>(this.apiUrl).pipe(
      catchError(this.handleError.bind(this))
    ).subscribe({
      next: (todos) => {
        this.updateState({ todos });
      },
      error: (error) => {
        console.error('Failed to load initial data:', error);
        // Fallback to empty array or show global error
        this.updateState({ todos: [] });
      }
    });
  }

  private updateState(partial: Partial<TodoState>): void {
    const currentState = this.stateSubject.value;
    this.stateSubject.next({
      ...currentState,
      ...partial
    });
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Client Error: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = `Server Error: ${error.status} - ${error.message}`;
      
      // Specific error handling based on status codes
      switch (error.status) {
        case 404:
          errorMessage = 'Todo not found';
          break;
        case 500:
          errorMessage = 'Internal server error';
          break;
        case 0:
          errorMessage = 'Backend server is not available';
          break;
      }
    }
    
    console.error('HTTP Error:', errorMessage, error);
    return throwError(() => errorMessage);
  }

  getAll(): Observable<Todo[]> {
    return this.todos$;
  }

  // Enhanced delete method with HTTP API call
  deleteItem(id: number): void {
    const currentState = this.stateSubject.value;
    
    // Add to loading state
    const newLoading = new Set(currentState.loading);
    newLoading.add(id);
    
    // Clear any previous errors for this item
    const newErrors = new Map(currentState.errors);
    newErrors.delete(id);
    
    this.updateState({ 
      loading: newLoading,
      errors: newErrors
    });

    // Make HTTP DELETE request
    this.http.delete(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        // Success: remove from todos and loading
        const state = this.stateSubject.value;
        const updatedTodos = state.todos?.filter(t => t.id !== id) ?? [];
        const updatedLoading = new Set(state.loading ?? []);
        updatedLoading.delete(id);
        
        this.updateState({
          todos: updatedTodos,
          loading: updatedLoading
        });
      }),
      catchError((error) => {
        // Error: remove from loading, add error
        console.error("🔥 BACKEND ERROR CAUGHT:", error);
        const state = this.stateSubject.value;
        const updatedLoading = new Set(state.loading ?? []);
        updatedLoading.delete(id);
        const updatedErrors = new Map(state.errors ?? []);
        
        // Use the formatted error message
        const errorMessage = 'Delete failed. Click to retry.';
        updatedErrors.set(id, errorMessage);
        
        this.updateState({
          loading: updatedLoading,
          errors: updatedErrors
        });
        
        // Return a successful observable to prevent error propagation
        return of(null);
      })
    ).subscribe({
      next: () => {
        // Operation completed (either success or handled error)
      },
      error: (error) => {
        // This should rarely execute now
        console.error(`Unexpected error deleting todo ${id}:`, error);
      }
    });
  }

  // Add new todo (bonus functionality)
  addTodo(task: string, priority: 1 | 2 | 3 = 2): Observable<Todo> {
    const newTodo = { task, priority };
    
    return this.http.post<Todo>(this.apiUrl, newTodo).pipe(
      tap((todo) => {
        // Add to local state
        const currentState = this.stateSubject.value;
        this.updateState({
          todos: [...currentState.todos, todo]
        });
      }),
      catchError(this.handleError.bind(this))
    );
  }

  // Update existing todo (bonus functionality)
  updateTodo(id: number, updates: Partial<Omit<Todo, 'id'>>): Observable<Todo> {
    return this.http.patch<Todo>(`${this.apiUrl}/${id}`, updates).pipe(
      tap((updatedTodo) => {
        // Update in local state
        const currentState = this.stateSubject.value;
        const updatedTodos = currentState.todos.map(todo => 
          todo.id === id ? updatedTodo : todo
        );
        this.updateState({
          todos: updatedTodos
        });
      }),
      catchError(this.handleError.bind(this))
    );
  }

  // Refresh data from server
  refresh(): void {
    this.loadInitialData();
  }

  // Check if item is being deleted
  isDeleting(id: number): Observable<boolean> {
    return this.loading$.pipe(
      map(loadingSet => loadingSet.has(id))
    );
  }

  // Get error for specific item
  getError(id: number): Observable<string | undefined> {
    return this.errors$.pipe(
      map(errorsMap => errorsMap.get(id))
    );
  }

  // Legacy method for compatibility (remove after testing)
  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
