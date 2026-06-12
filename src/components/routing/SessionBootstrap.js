import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { fetchSession } from '../../api/auth';
import { clearUser, finishSessionCheck, setUser } from '../../redux/reducers/userSlice';

const SessionBootstrap = ({ children }) => {
  const dispatch = useDispatch();

  useEffect(() => {
    fetchSession()
      .then((session) => dispatch(setUser(session)))
      .catch(() => dispatch(clearUser()))
      .finally(() => dispatch(finishSessionCheck()));
  }, [dispatch]);

  return children;
};

export default SessionBootstrap;
