import { Card, CardContent } from "@/components/ui/card"
import { ActivityTimeline } from "@/components/ikas/activity-timeline"

export default function ActivityTimelineEmpty() {
  return (
    <Card className="w-full max-w-lg">
      <CardContent>
        <ActivityTimeline events={[]} />
      </CardContent>
    </Card>
  )
}
