<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    // The three confirmed packages. The keys match the plan ids used by the React frontend.
    private function planCatalog(): array
    {
        return [
            'monthly' => ['name' => 'Monthly Membership', 'amount' => 200, 'duration_days' => 30],
            'half-month' => ['name' => '15-Session Monthly Membership', 'amount' => 150, 'duration_days' => 30, 'session_limit' => 15],
            'private-training' => ['name' => 'Private Training', 'amount' => 800, 'duration_days' => 90],
        ];
    }

    // The unique invoice number is always created here on the server, never in the browser.
    private function newInvoiceNumber(): string
    {
        do {
            $number = 'BNB-'.now()->format('Y').'-'.Str::upper(Str::random(8));
        } while (Invoice::where('invoice_number', $number)->exists());

        return $number;
    }

    public function plans()
    {
        $plans = collect($this->planCatalog())
            ->map(fn (array $plan, string $key) => ['id' => $key] + $plan)
            ->values();

        return response()->json([
            'plans' => $plans,
            'payment' => [
                'vodafone_cash' => '201020738569',
                'instapay' => '201210021752',
                'whatsapp' => '201210021752',
            ],
            'currency' => 'EGP',
        ]);
    }

    public function index(Request $request)
    {
        $invoices = Invoice::where('user_id', $request->user()->id)->latest()->get();

        return response()->json(['invoices' => $invoices]);
    }

    public function store(Request $request)
    {
        if (! $request->user()->hasCompleteProfile()) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'profile' => ['Complete your name, phone, height, and weight before requesting a membership.'],
            ]);
        }

        $data = $request->validate([
            'plan_key' => ['required', 'string', Rule::in(array_keys($this->planCatalog()))],
        ]);

        // If the member already has an unpaid invoice for this plan, return it instead of creating another one.
        $open = Invoice::where('user_id', $request->user()->id)
            ->where('plan_key', $data['plan_key'])
            ->where('status', 'awaiting_payment')
            ->first();

        // The amount and duration always come from the server, never from the request.
        $plan = $this->planCatalog()[$data['plan_key']];

        if ($open) {
            $open->update([
                'plan_name' => $plan['name'],
                'amount' => $plan['amount'],
                'duration_days' => $plan['duration_days'],
                'session_limit' => $plan['session_limit'] ?? null,
            ]);

            return response()->json(['invoice' => $open->fresh()]);
        }

        $invoice = Invoice::create([
            'user_id' => $request->user()->id,
            'plan_key' => $data['plan_key'],
            'plan_name' => $plan['name'],
            'amount' => $plan['amount'],
            'duration_days' => $plan['duration_days'],
            'session_limit' => $plan['session_limit'] ?? null,
            'status' => 'awaiting_payment',
            'invoice_number' => $this->newInvoiceNumber(),
        ]);

        return response()->json(['invoice' => $invoice], 201);
    }

    public function show(Request $request, Invoice $invoice)
    {
        abort_unless($request->user()->role === 'admin' || $invoice->user_id === $request->user()->id, 403);

        return response()->json(['invoice' => $invoice]);
    }

    public function uploadReceipt(Request $request, Invoice $invoice)
    {
        abort_unless($invoice->user_id === $request->user()->id, 403);

        // A receipt can be sent for a new invoice, or again after the administrator rejected the previous one.
        if (! in_array($invoice->status, ['awaiting_payment', 'rejected'], true)) {
            return response()->json(['message' => 'A receipt cannot be uploaded for this invoice now.'], 409);
        }

        $data = $request->validate([
            'receipt' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'mimetypes:image/jpeg,image/png,application/pdf', 'max:5120'],
            'payment_method' => ['required', Rule::in(['vodafone_cash', 'instapay'])],
        ]);

        $receipt = $data['receipt'];
        $temporaryPath = $receipt->getPathname();
        if (! $receipt->isValid()
            || ! is_string($temporaryPath)
            || $temporaryPath === ''
            || ! is_readable($temporaryPath)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'receipt' => ['The uploaded receipt could not be read. Please choose it again and retry.'],
            ]);
        }

        $extension = $receipt->guessExtension();
        if (! in_array($extension, ['jpg', 'jpeg', 'png', 'pdf'], true)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'receipt' => ['The uploaded receipt format is not supported.'],
            ]);
        }

        $oldPath = $invoice->receipt_path;
        $path = Storage::disk('local')->putFileAs(
            'receipts',
            $temporaryPath,
            Str::random(40).'.'.$extension
        );
        if (! $path) {
            throw new \RuntimeException('Could not store the invoice receipt.');
        }

        // forceFill is used because payment_method is not in the model's fillable list.
        $invoice->forceFill([
            'receipt_path' => $path,
            'payment_method' => $data['payment_method'],
            'status' => 'under_review',
            'admin_note' => null,
        ])->save();

        if ($oldPath) {
            Storage::disk('local')->delete($oldPath);
        }

        return response()->json([
            'message' => 'Receipt uploaded and waiting for admin review.',
            'invoice' => $invoice->fresh(),
        ]);
    }
}
