<?php

use App\Http\Controllers\EventController;
use App\Http\Controllers\RegistrationController;
use Illuminate\Support\Facades\Route;

// Routes pour les événements
Route::get('/events', [EventController::class, 'index']);
Route::post('/events', [EventController::class, 'store']);
Route::get('/events/{event}', [EventController::class, 'show']);
Route::put('/events/{event}', [EventController::class, 'update']);
Route::delete('/events/{event}', [EventController::class, 'destroy']);

// Routes pour les inscriptions
Route::post('/events/{event}/register', [RegistrationController::class, 'store']);
Route::get('/events/{event}/registrations', [RegistrationController::class, 'index']);
Route::delete('/registrations/{registration}', [RegistrationController::class, 'destroy']);