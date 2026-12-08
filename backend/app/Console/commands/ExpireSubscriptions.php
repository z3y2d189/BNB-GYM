<?php

namespace App\Console\Commands;

use App\Models\Subscription;
use Illuminate\Console\Command;

class ExpireSubscriptions extends Command
{
    protected $signature = 'subscriptions:expire';

    protected $description = 'Mark subscriptions whose end date has passed as expired.';

    public function handle(): int
    {
        $count = Subscription::where('status', 'active')
            ->where('ends_at', '<=', now())
            ->update(['status' => 'expired']);

        $this->info("Marked {$count} subscription(s) as expired.");

        return self::SUCCESS;
    }
}
