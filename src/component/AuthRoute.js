import React, { useEffect, useState } from 'react';
import { Route, Navigate } from 'react-router-dom';
import axios from 'axios';

const AuthRoute = ({ children, role, ...rest }) => {
    const [userRole, setUserRole] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUserRole = async () => {
            try {
                const response = await axios.get('http://localhost:8080/mall/role');
                setUserRole(response.data);
            } catch (error) {
                console.error('Error fetching user role', error);
            } finally {
                setLoading(false);
            }
        };

        fetchUserRole();
    }, []);

    if (loading) {
        return <div>Loading...</div>;
    }

    if (userRole !== role) {
        return <Navigate to="/login" />;
    }

    return (
        <Route {...rest} element={children} />
    );
};

export default AuthRoute;
