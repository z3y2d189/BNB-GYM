<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\NutritionProfileController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\StoreCategoryController;
use App\Http\Controllers\Api\StoreOrderController;
use App\Http\Controllers\Api\StoreProductController;
use App\Http\Controllers\Api\TrainerController;
use App\Http\Controllers\Api\TrainerAvailabilityController;
use App\Http\Controllers\Api\TrainingSessionNoteController;
use App\Http\Controllers\Api\TrainingRequestController;
use App\Http\Controllers\Api\TrainingMessageController;
use Illuminate\Support\Facades\Route;

// Public: the three confirmed plans and the payment details.
Route::get('/plans', [InvoiceController::class, 'plans']);
Route::get('/trainers', [TrainingRequestController::class, 'trainers']);
Route::get('/trainers/{trainer}/availability', [TrainerAvailabilityController::class, 'public']);
Route::get('/store/products', [StoreProductController::class, 'index']);
Route::get('/store/categories', [StoreCategoryController::class, 'index']);
Route::post('/store/orders', [StoreOrderController::class, 'store'])->middleware('throttle:10,1');

// Authentication.
Route::prefix('auth')->group(function () {
    // Rate limited to slow down password guessing and fake registrations.
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:6,1');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');

    // Any signed-in user, even if the account was suspended after sign-in.
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::patch('/profile', [AuthController::class, 'updateProfile']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::delete('/account', [AuthController::class, 'deleteAccount']);
    });
});

// Everything below needs a signed-in user whose account is approved.
Route::middleware(['auth:sanctum', 'approved'])->group(function () {
    Route::get('/announcements', [AnnouncementController::class, 'index']);
    Route::get('/training-notes', [TrainingSessionNoteController::class, 'memberIndex']);
    // Member: own invoices and receipts.
    Route::get('/invoices', [InvoiceController::class, 'index']);
    Route::post('/invoices', [InvoiceController::class, 'store']);
    Route::get('/invoices/{invoice}', [InvoiceController::class, 'show']);
    Route::post('/invoices/{invoice}/receipt', [InvoiceController::class, 'uploadReceipt'])->middleware('throttle:10,1');

    // Member: own current subscription.
    Route::get('/subscriptions', [SubscriptionController::class, 'index']);
    Route::get('/subscriptions/current', [SubscriptionController::class, 'current']);
    Route::post('/attendance/check-in', [AttendanceController::class, 'checkInWithQr']);
    Route::get('/nutrition-profile', [NutritionProfileController::class, 'show']);
    Route::patch('/nutrition-profile', [NutritionProfileController::class, 'update']);

    // Member: browse trainers, send a training request, and see the status of their own requests.
    Route::get('/training-requests', [TrainingRequestController::class, 'mine']);
    Route::post('/trainers/{trainer}/requests', [TrainingRequestController::class, 'store']);
    Route::patch('/training-requests/{trainingRequest}/cancel', [TrainingRequestController::class, 'cancel']);
    Route::get('/conversations/{participant}/messages', [TrainingMessageController::class, 'index']);
    Route::post('/conversations/{participant}/messages', [TrainingMessageController::class, 'store'])->middleware('throttle:30,1');

    // Trainer only: incoming requests, accept/reject, and their accepted members (read-only).
    Route::prefix('trainer')->middleware('trainer')->group(function () {
        Route::get('/availability', [TrainerAvailabilityController::class, 'index']);
        Route::put('/availability', [TrainerAvailabilityController::class, 'update']);
        Route::get('/requests', [TrainerController::class, 'requests']);
        Route::patch('/requests/{trainingRequest}/accept', [TrainerController::class, 'accept']);
        Route::patch('/requests/{trainingRequest}/reject', [TrainerController::class, 'reject']);
        Route::get('/members', [TrainerController::class, 'members']);
        Route::get('/members/{member}', [TrainerController::class, 'member']);
        Route::get('/members/{member}/nutrition-profile', [TrainerController::class, 'memberNutritionProfile']);
        Route::get('/members/{member}/notes', [TrainingSessionNoteController::class, 'trainerIndex']);
        Route::post('/members/{member}/notes', [TrainingSessionNoteController::class, 'store'])->middleware('throttle:30,1');
    });

    // Administrator only.
    Route::prefix('admin')->middleware('admin')->group(function () {
        Route::get('/announcements', [AnnouncementController::class, 'adminIndex']);
        Route::post('/announcements', [AnnouncementController::class, 'store'])->middleware('throttle:10,1');
        Route::get('/store/products', [StoreProductController::class, 'adminIndex']);
        Route::post('/store/products', [StoreProductController::class, 'store']);
        Route::patch('/store/products/{product}', [StoreProductController::class, 'update']);
        Route::delete('/store/products/{product}', [StoreProductController::class, 'destroy']);
        Route::get('/store/categories', [StoreCategoryController::class, 'adminIndex']);
        Route::post('/store/categories', [StoreCategoryController::class, 'store']);
        Route::patch('/store/categories/{category}', [StoreCategoryController::class, 'update']);
        Route::delete('/store/categories/{category}', [StoreCategoryController::class, 'destroy']);
        Route::get('/store/orders', [StoreOrderController::class, 'adminIndex']);
        Route::patch('/store/orders/{order}/status', [StoreOrderController::class, 'updateStatus']);

        Route::get('/users', [AdminController::class, 'users']);
        Route::patch('/users/{user}/role', [AdminController::class, 'changeRole']);
        Route::delete('/users/{user}', [AdminController::class, 'deleteUser']);
        Route::patch('/users/{user}/approve', [AdminController::class, 'approveUser']);
        Route::patch('/users/{user}/reject', [AdminController::class, 'rejectUser']);
        Route::patch('/users/{user}/suspend', [AdminController::class, 'suspendUser']);
        Route::patch('/users/{user}/reactivate', [AdminController::class, 'reactivateUser']);

        Route::get('/invoices', [AdminController::class, 'invoices']);
        Route::get('/subscriptions', [AdminController::class, 'subscriptions']);
        Route::patch('/subscriptions/{subscription}/terminate', [AdminController::class, 'terminateSubscription']);
        Route::get('/actions', [AdminController::class, 'actions']);
        Route::get('/attendance', [AttendanceController::class, 'members']);
        Route::post('/attendance/qr-token', [AttendanceController::class, 'issueQrToken']);
        Route::post('/attendance/members/{member}/check-in', [AttendanceController::class, 'manualCheckIn']);
        Route::get('/invoices/{invoice}/receipt', [AdminController::class, 'receipt']);
        Route::patch('/invoices/{invoice}/approve', [AdminController::class, 'approveInvoice']);
        Route::patch('/invoices/{invoice}/reject', [AdminController::class, 'rejectInvoice']);
    });
});
