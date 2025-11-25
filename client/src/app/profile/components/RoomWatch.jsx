import { useEffect, useState } from 'react';
import { requestGetRoomWatch } from '@/app/config/RoomWatch';

import RoomCardBody from '@/app/components/CardBody';

function RoomWatch() {
    const [roomWatch, setRoomWatch] = useState([]);

    useEffect(() => {
        const fetchRoomWatch = async () => {
            const res = await requestGetRoomWatch();
            setRoomWatch(res.metadata);
        };
        fetchRoomWatch();
    }, []);

    console.log(roomWatch);

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {roomWatch.map((room) => (
                <RoomCardBody key={room.id} room={room.room} />
            ))}
        </div>
    );
}

export default RoomWatch;
