<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\WebhookEventResource;
use App\Models\WebhookEvent;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class WebhookEventController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $events = WebhookEvent::query()->latest()->paginate(20);

        return WebhookEventResource::collection($events);
    }
}
