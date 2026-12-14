<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\InvoiceResource;
use App\Models\Invoice;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class InvoiceController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $invoices = Invoice::with(['subscription.customer', 'subscription.plan'])
            ->latest()
            ->paginate(20);

        return InvoiceResource::collection($invoices);
    }
}
